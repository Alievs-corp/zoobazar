package az.zoobazar.catalog.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

import az.zoobazar.catalog.Brand;
import az.zoobazar.catalog.BrandRepository;
import az.zoobazar.catalog.Category;
import az.zoobazar.catalog.CategoryRepository;
import az.zoobazar.catalog.PetType;
import az.zoobazar.catalog.ProductRepository;
import az.zoobazar.catalog.ProductStatus;
import az.zoobazar.catalog.ProductVariantRepository;
import az.zoobazar.catalog.admin.AdminProductRequests.ProductRequest;
import az.zoobazar.catalog.admin.ProductImportDtos.ImportError;
import az.zoobazar.catalog.admin.ProductImportDtos.ImportReport;
import az.zoobazar.security.AuthenticatedUser;
import az.zoobazar.security.Role;
import az.zoobazar.vendor.Vendor;
import az.zoobazar.vendor.VendorRepository;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class ProductImportServiceTest {

    private static final String HEADER =
            "slug,name_az,name_en,name_ru,category,brand,pet_type,status,images,sku,variant_az,price,compare_at_price,stock";

    @Mock
    private AdminProductService products;

    @Mock
    private ProductRepository productRepository;

    @Mock
    private ProductVariantRepository variantRepository;

    @Mock
    private CategoryRepository categories;

    @Mock
    private BrandRepository brands;

    @Mock
    private VendorRepository vendors;

    private final Validator validator = Validation.buildDefaultValidatorFactory().getValidator();
    private final AuthenticatedUser admin = new AuthenticatedUser(UUID.randomUUID(), Role.ADMIN);
    private final Vendor vendor = new Vendor();
    private final Category dogFood = new Category();
    private final Brand wild = new Brand();
    private ProductImportService service;

    @BeforeEach
    void setUp() {
        service = new ProductImportService(products, productRepository, variantRepository, categories, brands, vendors, validator);
        dogFood.setSlug("dog-food");
        wild.setSlug("wild");
        lenient().when(vendors.existsById(vendor.getId())).thenReturn(true);
        lenient().when(categories.findBySlug(anyString())).thenAnswer(
                invocation -> "dog-food".equals(invocation.getArgument(0)) ? Optional.of(dogFood) : Optional.empty());
        lenient().when(brands.findBySlug(anyString())).thenAnswer(
                invocation -> "wild".equals(invocation.getArgument(0)) ? Optional.of(wild) : Optional.empty());
    }

    private ImportReport run(boolean dryRun, String... lines) {
        String csv = String.join("\n", lines);
        return service.importCsv(admin, csv.getBytes(StandardCharsets.UTF_8), dryRun, vendor.getId());
    }

    private static List<String> describe(ImportReport report) {
        return report.errors().stream().map(error -> error.row() + " " + error.column() + " " + error.code()).toList();
    }

    @Test
    void groupsRowsBySlugAndCreatesEachProductWithItsVariants() {
        ImportReport report = run(
                false,
                HEADER,
                "Royal Kibble,Yem,Kibble,Корм,dog-food,wild,dog,active,https://cdn.test/a.webp|https://cdn.test/b.webp,RK-1,2 kg,\"12,50\",,10",
                "royal-kibble,,,,,,,,,RK-2,10 kg,49.90,59.90,4",
                "toy,Oyuncaq,,,dog-food,,,,,TOY-1,,5,,0");

        assertThat(report.errors()).isEmpty();
        assertThat(report.imported()).isTrue();
        assertThat(report).extracting(ImportReport::rows, ImportReport::products, ImportReport::variants).containsExactly(3, 2, 3);

        ArgumentCaptor<ProductRequest> created = ArgumentCaptor.forClass(ProductRequest.class);
        verify(products, times(2)).create(any(), created.capture());
        ProductRequest kibble = created.getAllValues().get(0);
        assertThat(kibble.slug()).isEqualTo("royal-kibble");
        assertThat(kibble.name().translations()).containsExactly(Map.entry("az", "Yem"), Map.entry("en", "Kibble"), Map.entry("ru", "Корм"));
        assertThat(kibble.categoryId()).isEqualTo(dogFood.getId());
        assertThat(kibble.brandId()).isEqualTo(wild.getId());
        assertThat(kibble.vendorId()).isEqualTo(vendor.getId());
        assertThat(kibble.petType()).isEqualTo(PetType.DOG);
        assertThat(kibble.status()).isEqualTo(ProductStatus.ACTIVE);
        assertThat(kibble.images()).containsExactly("https://cdn.test/a.webp", "https://cdn.test/b.webp");
        assertThat(kibble.variants()).extracting(variant -> variant.sku()).containsExactly("RK-1", "RK-2");
        assertThat(kibble.variants().get(0).price()).isEqualByComparingTo("12.50");
        assertThat(kibble.variants().get(1).compareAtPrice()).isEqualByComparingTo("59.90");
        assertThat(created.getAllValues().get(1).status()).isNull();
    }

    @Test
    void dryRunValidatesWithoutCreating() {
        ImportReport report = run(true, HEADER, "toy,Oyuncaq,,,dog-food,,,,,TOY-1,,5,,0");

        assertThat(report.dryRun()).isTrue();
        assertThat(report.imported()).isFalse();
        assertThat(report.products()).isEqualTo(1);
        assertThat(report.errors()).isEmpty();
        verify(products, never()).create(any(), any());
    }

    @Test
    void reportsEveryRowLevelErrorAndImportsNothing() {
        lenient().when(productRepository.existsBySlug("taken")).thenReturn(true);
        lenient().when(variantRepository.existsBySku("OLD-1")).thenReturn(true);

        ImportReport report = run(
                false,
                HEADER,
                "taken,Ad,,,dog-food,,,,,A-1,,5,,1",
                "no-name,,,,cats,ghost,dragon,live,ftp://x,A-2,,abc,,-1",
                "dupe,Ad,,,dog-food,,,,,A-1,,5,,1",
                "old,Ad,,,dog-food,,,,,OLD-1,,0,,2",
                ",Ad,,,dog-food,,,,,A-3,,5,,1");

        assertThat(report.imported()).isFalse();
        assertThat(describe(report)).containsExactly(
                "2 slug TAKEN",
                "3 name_az REQUIRED",
                "3 category NOT_FOUND",
                "3 brand NOT_FOUND",
                "3 pet_type INVALID",
                "3 status INVALID",
                "3 images INVALID",
                "3 price INVALID",
                "3 stock TOO_SMALL",
                "4 sku DUPLICATE",
                "5 sku TAKEN",
                "5 price TOO_SMALL",
                "6 slug REQUIRED");
        assertThat(report.products()).isZero();
        verify(products, never()).create(any(), any());
    }

    @Test
    void refusesAmbiguousMoneyInsteadOfReadingThousandsAsDecimals() {
        ImportReport report = run(
                false,
                HEADER,
                "a,Ad,,,dog-food,,,,,A-1,,\"1,250\",,1",
                "b,Ad,,,dog-food,,,,,B-1,,5,12.505,1");

        assertThat(describe(report)).containsExactly("2 price INVALID", "3 compare_at_price INVALID");
        verify(products, never()).create(any(), any());
    }

    @Test
    void refusesSlugsThatWouldMergeDifferentProducts() {
        ImportReport report = run(
                false,
                HEADER,
                "корм,Ad,,,dog-food,,,,,A-1,,5,,1",
                "лежанка,Ad,,,dog-food,,,,,B-1,,5,,1",
                "сухой-1,Ad,,,dog-food,,,,,C-1,,5,,1",
                "---,Ad,,,dog-food,,,,,D-1,,5,,1");

        assertThat(describe(report)).containsExactly("2 slug INVALID", "3 slug INVALID", "4 slug INVALID", "5 slug INVALID");
        verify(products, never()).create(any(), any());
    }

    @Test
    void checksTheHeaderFirst() {
        ImportReport report = run(false, "slug,name_az,colour,colour", "toy,Oyuncaq,red,red");

        assertThat(describe(report)).containsExactly(
                "1 category MISSING_COLUMN",
                "1 sku MISSING_COLUMN",
                "1 price MISSING_COLUMN",
                "1 stock MISSING_COLUMN",
                "1 colour UNKNOWN_COLUMN",
                "1 colour DUPLICATE");
        verify(products, never()).create(any(), any());
    }

    @Test
    void refusesEmptyFilesAndFilesWithoutRows() {
        assertThat(describe(run(false, ""))).containsExactly("0 null EMPTY_FILE");
        assertThat(describe(run(false, HEADER))).containsExactly("0 null EMPTY_FILE");
    }

    @Test
    void refusesMoreRowsThanTheLimit() {
        String[] lines = new String[ProductImportService.MAX_ROWS + 2];
        lines[0] = HEADER;
        for (int index = 1; index < lines.length; index++) {
            lines[index] = "p" + index + ",Ad,,,dog-food,,,,,S" + index + ",,5,,1";
        }
        assertThat(describe(run(false, lines))).containsExactly("0 null TOO_MANY_ROWS");
    }

    @Test
    void staffMustNameAnExistingVendor() {
        byte[] csv = (HEADER + "\ntoy,Oyuncaq,,,dog-food,,,,,TOY-1,,5,,0").getBytes(StandardCharsets.UTF_8);

        ImportReport missing = service.importCsv(admin, csv, false, null);
        ImportReport unknown = service.importCsv(admin, csv, false, UUID.randomUUID());

        assertThat(missing.errors()).extracting(ImportError::code).containsExactly("VENDOR_REQUIRED");
        assertThat(unknown.errors()).extracting(ImportError::code).containsExactly("NOT_FOUND");
        verify(products, never()).create(any(), any());
    }

    @Test
    void vendorsImportIntoTheirOwnShop() {
        AuthenticatedUser vendorUser = new AuthenticatedUser(UUID.randomUUID(), Role.VENDOR);
        lenient().when(vendors.findByOwnerId(vendorUser.id())).thenReturn(Optional.of(vendor));
        byte[] csv = (HEADER + "\ntoy,Oyuncaq,,,dog-food,,,,,TOY-1,,5,,0").getBytes(StandardCharsets.UTF_8);

        ImportReport report = service.importCsv(vendorUser, csv, false, null);

        assertThat(report.errors()).isEmpty();
        verify(products).create(any(), any());
    }
}
