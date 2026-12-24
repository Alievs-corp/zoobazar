package az.zoobazar.catalog.admin;

import az.zoobazar.audit.AuditService;
import az.zoobazar.catalog.BrandRepository;
import az.zoobazar.catalog.CatalogDtos.ProductDetail;
import az.zoobazar.catalog.CatalogDtos.ProductSummary;
import az.zoobazar.catalog.CatalogDtos.VariantResponse;
import az.zoobazar.catalog.CatalogService;
import az.zoobazar.catalog.CategoryRepository;
import az.zoobazar.catalog.Product;
import az.zoobazar.catalog.ProductFilter;
import az.zoobazar.catalog.ProductRepository;
import az.zoobazar.catalog.ProductSort;
import az.zoobazar.catalog.ProductSpecifications;
import az.zoobazar.catalog.ProductStatus;
import az.zoobazar.catalog.ProductVariant;
import az.zoobazar.catalog.ProductVariantRepository;
import az.zoobazar.catalog.admin.AdminProductRequests.ProductRequest;
import az.zoobazar.catalog.admin.AdminProductRequests.VariantRequest;
import az.zoobazar.common.ApiException;
import az.zoobazar.common.PageResponse;
import az.zoobazar.common.Slugs;
import az.zoobazar.security.AuthenticatedUser;
import az.zoobazar.security.Role;
import az.zoobazar.stock.StockHistory;
import az.zoobazar.stock.StockReason;
import az.zoobazar.vendor.Vendor;
import az.zoobazar.vendor.VendorRepository;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.UUID;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminProductService {

    private final ProductRepository products;
    private final ProductVariantRepository variants;
    private final CategoryRepository categories;
    private final BrandRepository brands;
    private final VendorRepository vendors;
    private final AuditService audit;
    private final StockHistory stockHistory;

    public AdminProductService(
            ProductRepository products,
            ProductVariantRepository variants,
            CategoryRepository categories,
            BrandRepository brands,
            VendorRepository vendors,
            AuditService audit,
            StockHistory stockHistory) {
        this.products = products;
        this.variants = variants;
        this.categories = categories;
        this.brands = brands;
        this.vendors = vendors;
        this.audit = audit;
        this.stockHistory = stockHistory;
    }

    @Transactional(readOnly = true)
    public PageResponse<ProductSummary> list(
            AuthenticatedUser actor, String query, ProductStatus status, String sort, int page, int size) {
        UUID vendorScope = vendorScope(actor);
        ProductFilter filter = new ProductFilter(query, null, null, null, vendorScope, null, null, null, status);
        PageRequest pageable = PageRequest.of(
                Math.max(page, 0), CatalogService.clampSize(size), ProductSort.parse(sort).sort());
        return PageResponse.of(products.findAll(ProductSpecifications.matching(filter), pageable), ProductSummary::from);
    }

    @Transactional(readOnly = true)
    public ProductDetail get(AuthenticatedUser actor, UUID id) {
        return ProductDetail.from(findOwned(actor, id), false);
    }

    @Transactional
    public ProductDetail create(AuthenticatedUser actor, ProductRequest request) {
        if (request.variants() == null || request.variants().isEmpty()) {
            throw ApiException.badRequest("At least one variant is required");
        }
        Product product = new Product();
        product.setVendor(resolveVendor(actor, request));
        applyFields(product, request);
        product.setSlug(Slugs.unique(
                request.slug() == null || request.slug().isBlank() ? request.name().primary() : request.slug(),
                products::existsBySlug));
        product.setStatus(request.status() == null ? ProductStatus.DRAFT : request.status());
        for (VariantRequest variantRequest : request.variants()) {
            product.addVariant(newVariant(variantRequest));
        }
        Product saved = products.save(product);
        ProductDetail after = ProductDetail.from(saved, false);
        audit.record("PRODUCT_CREATE", "Product", saved.getId(), null, after);
        return after;
    }

    @Transactional
    public ProductDetail update(AuthenticatedUser actor, UUID id, ProductRequest request) {
        Product product = findOwned(actor, id);
        ProductDetail before = ProductDetail.from(product, false);
        applyFields(product, request);
        if (request.status() != null) {
            product.setStatus(request.status());
        }
        if (request.slug() != null && !request.slug().isBlank()) {
            String slug = Slugs.of(request.slug());
            if (!slug.equals(product.getSlug())) {
                if (products.existsBySlug(slug)) {
                    throw ApiException.conflict("Slug already in use");
                }
                product.setSlug(slug);
            }
        }
        products.flush();
        ProductDetail after = ProductDetail.from(product, false);
        audit.record("PRODUCT_UPDATE", "Product", id, before, after);
        return after;
    }

    @Transactional
    public void archive(AuthenticatedUser actor, UUID id) {
        Product product = findOwned(actor, id);
        ProductDetail before = ProductDetail.from(product, false);
        product.setStatus(ProductStatus.ARCHIVED);
        audit.record("PRODUCT_ARCHIVE", "Product", id, before, ProductDetail.from(product, false));
    }

    @Transactional
    public VariantResponse addVariant(AuthenticatedUser actor, UUID productId, VariantRequest request) {
        Product product = findOwned(actor, productId);
        ProductVariant variant = newVariant(request);
        product.addVariant(variant);
        products.flush();
        VariantResponse after = VariantResponse.from(variant);
        audit.record("VARIANT_CREATE", "ProductVariant", variant.getId(), null, after);
        return after;
    }

    @Transactional
    public VariantResponse updateVariant(AuthenticatedUser actor, UUID productId, UUID variantId, VariantRequest request) {
        Product product = findOwned(actor, productId);
        ProductVariant variant = findVariant(product, variantId);
        VariantResponse before = VariantResponse.from(variant);
        if (!variant.getSku().equals(request.sku()) && variants.existsBySku(request.sku())) {
            throw ApiException.conflict("SKU already in use");
        }
        applyVariant(variant, request);
        product.recalculateMinPrice();
        products.flush();
        VariantResponse after = VariantResponse.from(variant);
        audit.record("VARIANT_UPDATE", "ProductVariant", variantId, before, after);
        int delta = after.stock() - before.stock();
        if (delta != 0) {
            stockHistory.record(actor, variant, delta, StockReason.PRODUCT_EDIT, null);
        }
        return after;
    }

    @Transactional
    public void deleteVariant(AuthenticatedUser actor, UUID productId, UUID variantId) {
        Product product = findOwned(actor, productId);
        ProductVariant variant = findVariant(product, variantId);
        if (product.getVariants().size() == 1) {
            throw ApiException.conflict("A product needs at least one variant");
        }
        VariantResponse before = VariantResponse.from(variant);
        product.removeVariant(variant);
        audit.record("VARIANT_DELETE", "ProductVariant", variantId, before, null);
    }

    private ProductVariant findVariant(Product product, UUID variantId) {
        return product.getVariants().stream()
                .filter(v -> v.getId().equals(variantId))
                .findFirst()
                .orElseThrow(() -> ApiException.notFound("Variant not found"));
    }

    private ProductVariant newVariant(VariantRequest request) {
        if (variants.existsBySku(request.sku())) {
            throw ApiException.conflict("SKU already in use");
        }
        ProductVariant variant = new ProductVariant();
        applyVariant(variant, request);
        return variant;
    }

    private void applyVariant(ProductVariant variant, VariantRequest request) {
        variant.setSku(request.sku().trim());
        variant.setName(request.name() == null ? null : request.name().primary());
        variant.setNameTranslations(request.name() == null ? new LinkedHashMap<>() : request.name().translations());
        variant.setPrice(request.price());
        variant.setCompareAtPrice(request.compareAtPrice());
        variant.setStock(request.stock());
        variant.setWeight(request.weight());
        variant.setBarcode(request.barcode());
        variant.setActive(request.active() == null || request.active());
    }

    private void applyFields(Product product, ProductRequest request) {
        product.setName(request.name().primary());
        product.setNameTranslations(request.name().translations());
        product.setDescription(request.description() == null ? null : request.description().primary());
        product.setDescriptionTranslations(
                request.description() == null ? new LinkedHashMap<>() : request.description().translations());
        product.setPetType(request.petType());
        product.setCategory(categories.findById(request.categoryId())
                .orElseThrow(() -> ApiException.badRequest("Category not found")));
        product.setBrand(request.brandId() == null
                ? null
                : brands.findById(request.brandId()).orElseThrow(() -> ApiException.badRequest("Brand not found")));
        product.setImages(request.images() == null ? new ArrayList<>() : new ArrayList<>(request.images()));
        product.setAttributes(
                request.attributes() == null ? new LinkedHashMap<>() : new LinkedHashMap<>(request.attributes()));
    }

    private Vendor resolveVendor(AuthenticatedUser actor, ProductRequest request) {
        if (actor.role() == Role.VENDOR) {
            return vendors.findByOwnerId(actor.id()).orElseThrow(() -> ApiException.forbidden("No vendor account"));
        }
        if (request.vendorId() == null) {
            throw ApiException.badRequest("vendorId is required");
        }
        return vendors.findById(request.vendorId()).orElseThrow(() -> ApiException.badRequest("Vendor not found"));
    }

    private UUID vendorScope(AuthenticatedUser actor) {
        if (actor.role() != Role.VENDOR) {
            return null;
        }
        return vendors.findByOwnerId(actor.id()).map(Vendor::getId).orElseThrow(() -> ApiException.forbidden("No vendor account"));
    }

    private Product findOwned(AuthenticatedUser actor, UUID id) {
        Product product = products.findWithDetailsById(id).orElseThrow(() -> ApiException.notFound("Product not found"));
        UUID scope = vendorScope(actor);
        if (scope != null && !scope.equals(product.getVendor().getId())) {
            throw ApiException.notFound("Product not found");
        }
        return product;
    }
}
