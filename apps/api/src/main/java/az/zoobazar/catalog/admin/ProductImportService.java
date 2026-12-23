package az.zoobazar.catalog.admin;

import az.zoobazar.catalog.Brand;
import az.zoobazar.catalog.BrandRepository;
import az.zoobazar.catalog.Category;
import az.zoobazar.catalog.CategoryRepository;
import az.zoobazar.catalog.PetType;
import az.zoobazar.catalog.ProductRepository;
import az.zoobazar.catalog.ProductStatus;
import az.zoobazar.catalog.ProductVariantRepository;
import az.zoobazar.catalog.admin.AdminProductRequests.ProductDescription;
import az.zoobazar.catalog.admin.AdminProductRequests.ProductName;
import az.zoobazar.catalog.admin.AdminProductRequests.ProductRequest;
import az.zoobazar.catalog.admin.AdminProductRequests.VariantName;
import az.zoobazar.catalog.admin.AdminProductRequests.VariantRequest;
import az.zoobazar.catalog.admin.ProductImportDtos.ImportError;
import az.zoobazar.catalog.admin.ProductImportDtos.ImportReport;
import az.zoobazar.common.CsvReader;
import az.zoobazar.common.Slugs;
import az.zoobazar.security.AuthenticatedUser;
import az.zoobazar.security.Role;
import az.zoobazar.vendor.VendorRepository;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validator;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.lang.annotation.Annotation;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProductImportService {

    public static final int MAX_ROWS = 1000;

    public static final List<String> COLUMNS = List.of(
            "slug", "name_az", "name_en", "name_ru",
            "description_az", "description_en", "description_ru",
            "category", "brand", "pet_type", "status", "images",
            "sku", "variant_az", "variant_en", "variant_ru",
            "price", "compare_at_price", "stock", "weight", "barcode");

    private static final List<String> REQUIRED_COLUMNS = List.of("slug", "name_az", "category", "sku", "price", "stock");

    private static final Map<String, String> PRODUCT_PATHS = Map.ofEntries(
            Map.entry("name.az", "name_az"), Map.entry("name.en", "name_en"), Map.entry("name.ru", "name_ru"),
            Map.entry("name", "name_az"), Map.entry("slug", "slug"), Map.entry("categoryId", "category"),
            Map.entry("description.az", "description_az"), Map.entry("description.en", "description_en"),
            Map.entry("description.ru", "description_ru"));

    private static final Map<String, String> VARIANT_PATHS = Map.ofEntries(
            Map.entry("sku", "sku"), Map.entry("name.az", "variant_az"), Map.entry("name.en", "variant_en"),
            Map.entry("name.ru", "variant_ru"), Map.entry("price", "price"), Map.entry("compareAtPrice", "compare_at_price"),
            Map.entry("stock", "stock"), Map.entry("weight", "weight"), Map.entry("barcode", "barcode"));

    private static final Pattern VARIANT_PATH = Pattern.compile("variants\\[(\\d+)]\\.(.+)");
    private static final Pattern MONEY = Pattern.compile("-?\\d{1,10}([.,]\\d{1,2})?");
    private static final Pattern WEIGHT = Pattern.compile("-?\\d{1,9}([.,]\\d{1,3})?");
    private static final String IMAGE_SEPARATOR = "\\|";

    private final AdminProductService products;
    private final ProductRepository productRepository;
    private final ProductVariantRepository variantRepository;
    private final CategoryRepository categories;
    private final BrandRepository brands;
    private final VendorRepository vendors;
    private final Validator validator;

    public ProductImportService(
            AdminProductService products,
            ProductRepository productRepository,
            ProductVariantRepository variantRepository,
            CategoryRepository categories,
            BrandRepository brands,
            VendorRepository vendors,
            Validator validator) {
        this.products = products;
        this.productRepository = productRepository;
        this.variantRepository = variantRepository;
        this.categories = categories;
        this.brands = brands;
        this.vendors = vendors;
        this.validator = validator;
    }

    private record Row(int number, Map<String, String> cells) {

        String get(String column) {
            return cells.getOrDefault(column, "").trim();
        }
    }

    private record Group(String slug, List<Row> rows) {
    }

    private record Planned(Group group, ProductRequest request) {
    }

    private static final class Errors {

        private final List<ImportError> list = new ArrayList<>();
        private final Set<String> seen = new HashSet<>();

        void add(int row, String column, String code, String message) {
            if (seen.add(row + "|" + column + "|" + code)) {
                list.add(new ImportError(row, column, code, message));
            }
        }

        boolean isEmpty() {
            return list.isEmpty();
        }

        List<ImportError> sorted() {
            return list.stream()
                    .sorted((left, right) -> left.row() != right.row()
                            ? Integer.compare(left.row(), right.row())
                            : Integer.compare(position(left.column()), position(right.column())))
                    .toList();
        }

        private static int position(String column) {
            if (column == null) {
                return -1;
            }
            int index = COLUMNS.indexOf(column);
            return index < 0 ? COLUMNS.size() : index;
        }
    }

    @Transactional
    public ImportReport importCsv(AuthenticatedUser actor, byte[] content, boolean dryRun, UUID vendorId) {
        Errors errors = new Errors();
        List<List<String>> records = CsvReader.parse(new String(content, StandardCharsets.UTF_8));
        if (records.isEmpty()) {
            errors.add(0, null, "EMPTY_FILE", "The file is empty");
            return report(dryRun, false, 0, 0, 0, errors);
        }
        List<String> header = records.get(0).stream().map(cell -> cell.trim().toLowerCase(Locale.ROOT)).toList();
        checkHeader(header, errors);
        int dataRows = records.size() - 1;
        if (dataRows == 0) {
            errors.add(0, null, "EMPTY_FILE", "The file has no product rows");
        }
        if (dataRows > MAX_ROWS) {
            errors.add(0, null, "TOO_MANY_ROWS", "A file can have at most " + MAX_ROWS + " rows");
        }
        if (actor.role() == Role.VENDOR && vendors.findByOwnerId(actor.id()).isEmpty()) {
            errors.add(0, null, "VENDOR_REQUIRED", "This account has no vendor");
        }
        if (actor.role() != Role.VENDOR && vendorId == null) {
            errors.add(0, null, "VENDOR_REQUIRED", "Choose the vendor the products belong to");
        } else if (actor.role() != Role.VENDOR && !vendors.existsById(vendorId)) {
            errors.add(0, null, "NOT_FOUND", "Vendor not found");
        }
        if (!errors.isEmpty()) {
            return report(dryRun, false, dataRows, 0, 0, errors);
        }

        List<Group> groups = group(rows(header, records), errors);
        List<Planned> planned = new ArrayList<>();
        Set<String> skus = new HashSet<>();
        for (Group group : groups) {
            plan(group, vendorId, skus, errors).ifPresent(planned::add);
        }
        int variantCount = planned.stream().mapToInt(entry -> entry.request().variants().size()).sum();
        if (!errors.isEmpty() || dryRun) {
            return report(dryRun, false, dataRows, planned.size(), variantCount, errors);
        }
        for (Planned entry : planned) {
            products.create(actor, entry.request());
        }
        return report(false, true, dataRows, planned.size(), variantCount, errors);
    }

    private void checkHeader(List<String> header, Errors errors) {
        for (String column : REQUIRED_COLUMNS) {
            if (!header.contains(column)) {
                errors.add(1, column, "MISSING_COLUMN", "Column " + column + " is missing");
            }
        }
        Set<String> seen = new HashSet<>();
        for (String column : header) {
            if (!column.isEmpty() && !COLUMNS.contains(column)) {
                errors.add(1, column, "UNKNOWN_COLUMN", "Column " + column + " is not known");
            }
            if (!seen.add(column)) {
                errors.add(1, column, "DUPLICATE", "Column " + column + " appears twice");
            }
        }
    }

    private List<Row> rows(List<String> header, List<List<String>> records) {
        List<Row> rows = new ArrayList<>();
        for (int index = 1; index < records.size(); index++) {
            List<String> record = records.get(index);
            Map<String, String> cells = new HashMap<>();
            for (int column = 0; column < header.size() && column < record.size(); column++) {
                cells.put(header.get(column), record.get(column));
            }
            rows.add(new Row(index + 1, cells));
        }
        return rows;
    }

    private List<Group> group(List<Row> rows, Errors errors) {
        Map<String, Group> groups = new LinkedHashMap<>();
        for (Row row : rows) {
            String slug = row.get("slug");
            if (slug.isEmpty()) {
                errors.add(row.number(), "slug", "REQUIRED", "slug is required; rows with the same slug form one product");
                continue;
            }
            if (!keepsEveryCharacter(slug)) {
                errors.add(row.number(), "slug", "INVALID", "slug must use Latin letters and digits");
                continue;
            }
            groups.computeIfAbsent(Slugs.of(slug), key -> new Group(key, new ArrayList<>())).rows().add(row);
        }
        return List.copyOf(groups.values());
    }

    private static boolean keepsEveryCharacter(String slug) {
        String folded = Normalizer.normalize(slug.replaceAll("[əƏıİ]", "a"), Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        return folded.codePoints().anyMatch(Character::isLetterOrDigit)
                && folded.codePoints().filter(Character::isLetterOrDigit).allMatch(point -> point < 128);
    }

    private Optional<Planned> plan(Group group, UUID vendorId, Set<String> skus, Errors errors) {
        Row first = group.rows().get(0);
        int before = errors.list.size();

        if (productRepository.existsBySlug(group.slug())) {
            errors.add(first.number(), "slug", "TAKEN", "A product with this slug already exists");
        }
        UUID categoryId = null;
        String categorySlug = first.get("category");
        if (!categorySlug.isEmpty()) {
            Optional<Category> category = categories.findBySlug(categorySlug);
            if (category.isEmpty()) {
                errors.add(first.number(), "category", "NOT_FOUND", "No category with slug " + categorySlug);
            } else {
                categoryId = category.get().getId();
            }
        }
        UUID brandId = null;
        String brandSlug = first.get("brand");
        if (!brandSlug.isEmpty()) {
            Optional<Brand> brand = brands.findBySlug(brandSlug);
            if (brand.isEmpty()) {
                errors.add(first.number(), "brand", "NOT_FOUND", "No brand with slug " + brandSlug);
            } else {
                brandId = brand.get().getId();
            }
        }
        PetType petType = parseEnum(PetType.class, first, "pet_type", errors);
        ProductStatus status = parseEnum(ProductStatus.class, first, "status", errors);
        List<String> images = first.get("images").isEmpty()
                ? List.of()
                : Arrays.stream(first.get("images").split(IMAGE_SEPARATOR)).map(String::trim).filter(url -> !url.isEmpty()).toList();
        for (String url : images) {
            String lower = url.toLowerCase(Locale.ROOT);
            if (!lower.startsWith("https://") && !lower.startsWith("http://")) {
                errors.add(first.number(), "images", "INVALID", "Images must be http(s) addresses separated by |");
            }
        }

        List<VariantRequest> variants = new ArrayList<>();
        for (Row row : group.rows()) {
            String sku = row.get("sku");
            if (!sku.isEmpty() && !skus.add(sku.toLowerCase(Locale.ROOT))) {
                errors.add(row.number(), "sku", "DUPLICATE", "This SKU appears more than once in the file");
            } else if (!sku.isEmpty() && variantRepository.existsBySku(sku)) {
                errors.add(row.number(), "sku", "TAKEN", "A variant with this SKU already exists");
            }
            variants.add(new VariantRequest(
                    sku,
                    new VariantName(blank(row.get("variant_az")), blank(row.get("variant_en")), blank(row.get("variant_ru"))),
                    parseDecimal(row, "price", MONEY, errors),
                    parseDecimal(row, "compare_at_price", MONEY, errors),
                    parseInteger(row, "stock", errors),
                    parseDecimal(row, "weight", WEIGHT, errors),
                    blank(row.get("barcode")),
                    true));
        }

        ProductRequest request = new ProductRequest(
                new ProductName(blank(first.get("name_az")), blank(first.get("name_en")), blank(first.get("name_ru"))),
                group.slug(),
                categoryId,
                brandId,
                vendorId,
                new ProductDescription(
                        blank(first.get("description_az")), blank(first.get("description_en")), blank(first.get("description_ru"))),
                petType,
                status,
                images,
                null,
                variants);
        for (ConstraintViolation<ProductRequest> violation : validator.validate(request)) {
            addViolation(group, violation, errors);
        }
        return errors.list.size() == before ? Optional.of(new Planned(group, request)) : Optional.empty();
    }

    private void addViolation(Group group, ConstraintViolation<ProductRequest> violation, Errors errors) {
        String path = violation.getPropertyPath().toString();
        String code = code(violation.getConstraintDescriptor().getAnnotation());
        Matcher variant = VARIANT_PATH.matcher(path);
        if (variant.matches()) {
            int index = Integer.parseInt(variant.group(1));
            Row row = group.rows().get(Math.min(index, group.rows().size() - 1));
            String column = VARIANT_PATHS.get(variant.group(2));
            if (column != null && !row.get(column).isEmpty() && "REQUIRED".equals(code)) {
                return;
            }
            errors.add(row.number(), column, code, violation.getMessage());
            return;
        }
        Row first = group.rows().get(0);
        String column = path.startsWith("images") ? "images" : PRODUCT_PATHS.get(path);
        if ("category".equals(column) && !first.get("category").isEmpty()) {
            return;
        }
        errors.add(first.number(), column, code, violation.getMessage());
    }

    private static String code(Annotation annotation) {
        if (annotation instanceof NotBlank || annotation instanceof NotNull) {
            return "REQUIRED";
        }
        if (annotation instanceof Size) {
            return "TOO_LONG";
        }
        if (annotation instanceof DecimalMin || annotation instanceof Min) {
            return "TOO_SMALL";
        }
        return "INVALID";
    }

    private static <E extends Enum<E>> E parseEnum(Class<E> type, Row row, String column, Errors errors) {
        String value = row.get(column);
        if (value.isEmpty()) {
            return null;
        }
        try {
            return Enum.valueOf(type, value.toUpperCase(Locale.ROOT).replace('-', '_').replace(' ', '_'));
        } catch (IllegalArgumentException e) {
            List<String> allowed = Arrays.stream(type.getEnumConstants()).map(Enum::name).toList();
            errors.add(row.number(), column, "INVALID", column + " must be one of " + allowed);
            return null;
        }
    }

    private static BigDecimal parseDecimal(Row row, String column, Pattern format, Errors errors) {
        String value = row.get(column).replace(" ", "");
        if (value.isEmpty()) {
            return null;
        }
        if (!format.matcher(value).matches()) {
            errors.add(row.number(), column, "INVALID", column + " must be a number like 12.50");
            return null;
        }
        return new BigDecimal(value.replace(',', '.'));
    }

    private static Integer parseInteger(Row row, String column, Errors errors) {
        String value = row.get(column).replace(" ", "");
        if (value.isEmpty()) {
            return null;
        }
        try {
            return Integer.valueOf(value);
        } catch (NumberFormatException e) {
            errors.add(row.number(), column, "INVALID", column + " must be a whole number");
            return null;
        }
    }

    private static String blank(String value) {
        return value.isEmpty() ? null : value;
    }

    private static ImportReport report(boolean dryRun, boolean imported, int rows, int products, int variants, Errors errors) {
        return new ImportReport(dryRun, imported, rows, products, variants, errors.sorted());
    }
}
