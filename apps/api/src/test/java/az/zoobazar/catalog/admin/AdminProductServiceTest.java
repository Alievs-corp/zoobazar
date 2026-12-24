package az.zoobazar.catalog.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;

import az.zoobazar.audit.AuditService;
import az.zoobazar.catalog.BrandRepository;
import az.zoobazar.catalog.CatalogDtos.ProductDetail;
import az.zoobazar.catalog.Category;
import az.zoobazar.catalog.CategoryRepository;
import az.zoobazar.catalog.Product;
import az.zoobazar.catalog.ProductRepository;
import az.zoobazar.catalog.ProductStatus;
import az.zoobazar.catalog.ProductVariant;
import az.zoobazar.catalog.ProductVariantRepository;
import az.zoobazar.catalog.admin.AdminProductRequests.ProductDescription;
import az.zoobazar.catalog.admin.AdminProductRequests.ProductName;
import az.zoobazar.catalog.admin.AdminProductRequests.ProductRequest;
import az.zoobazar.catalog.admin.AdminProductRequests.VariantName;
import az.zoobazar.catalog.admin.AdminProductRequests.VariantRequest;
import az.zoobazar.common.ApiException;
import az.zoobazar.security.AuthenticatedUser;
import az.zoobazar.security.Role;
import az.zoobazar.stock.StockHistory;
import az.zoobazar.stock.StockReason;
import az.zoobazar.vendor.Vendor;
import az.zoobazar.vendor.VendorRepository;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

@ExtendWith(MockitoExtension.class)
class AdminProductServiceTest {

    @Mock
    private ProductRepository products;

    @Mock
    private ProductVariantRepository variants;

    @Mock
    private CategoryRepository categories;

    @Mock
    private BrandRepository brands;

    @Mock
    private VendorRepository vendors;

    @Mock
    private AuditService audit;

    @Mock
    private StockHistory stockHistory;

    private AdminProductService service;
    private Category category;
    private Vendor vendorA;
    private Vendor vendorB;

    @BeforeEach
    void setUp() {
        service = new AdminProductService(products, variants, categories, brands, vendors, audit, stockHistory);
        category = new Category();
        category.setName("Dogs");
        category.setSlug("dogs");
        vendorA = new Vendor();
        vendorA.setName("A");
        vendorA.setSlug("a");
        vendorB = new Vendor();
        vendorB.setName("B");
        vendorB.setSlug("b");
    }

    private ProductRequest request(UUID vendorId) {
        return new ProductRequest(
                new ProductName("Kibble", "Kibble EN", null),
                null,
                category.getId(),
                null,
                vendorId,
                new ProductDescription("desc", null, "описание"),
                null,
                ProductStatus.ACTIVE,
                List.of("img.webp"),
                null,
                List.of(new VariantRequest("SKU-1", new VariantName("1 kg", null, null), new BigDecimal("9.90"), null, 4, null, null, true)));
    }

    private Product existingProduct(Vendor vendor) {
        Product product = new Product();
        product.setVendor(vendor);
        product.setCategory(category);
        product.setName("Kibble");
        product.setSlug("kibble");
        ProductVariant variant = new ProductVariant();
        variant.setSku("SKU-1");
        variant.setPrice(new BigDecimal("9.90"));
        product.addVariant(variant);
        return product;
    }

    @Test
    void adminCreateWritesProductAndAuditEntry() {
        AuthenticatedUser admin = new AuthenticatedUser(UUID.randomUUID(), Role.ADMIN);
        when(categories.findById(category.getId())).thenReturn(Optional.of(category));
        when(vendors.findById(vendorA.getId())).thenReturn(Optional.of(vendorA));
        when(products.existsBySlug("kibble")).thenReturn(false);
        when(variants.existsBySku("SKU-1")).thenReturn(false);
        when(products.save(any(Product.class))).thenAnswer(i -> i.getArgument(0));

        ProductDetail created = service.create(admin, request(vendorA.getId()));

        assertThat(created.slug()).isEqualTo("kibble");
        assertThat(created.minPrice()).isEqualByComparingTo("9.90");
        assertThat(created.variants()).hasSize(1);
        verify(audit).record(eq("PRODUCT_CREATE"), eq("Product"), any(UUID.class), isNull(), any(ProductDetail.class));
    }

    @Test
    void storesEveryLanguageAndKeepsAzerbaijaniAsThePrimaryName() {
        AuthenticatedUser admin = new AuthenticatedUser(UUID.randomUUID(), Role.ADMIN);
        when(categories.findById(category.getId())).thenReturn(Optional.of(category));
        when(vendors.findById(vendorA.getId())).thenReturn(Optional.of(vendorA));
        when(products.existsBySlug("kibble")).thenReturn(false);
        when(variants.existsBySku("SKU-1")).thenReturn(false);
        when(products.save(any(Product.class))).thenAnswer(i -> i.getArgument(0));

        ProductDetail created = service.create(admin, request(vendorA.getId()));

        assertThat(created.name()).isEqualTo("Kibble");
        assertThat(created.nameTranslations()).containsExactly(Map.entry("az", "Kibble"), Map.entry("en", "Kibble EN"));
        assertThat(created.description()).isEqualTo("desc");
        assertThat(created.descriptionTranslations()).containsExactly(Map.entry("az", "desc"), Map.entry("ru", "описание"));
        assertThat(created.variants().get(0).nameTranslations()).containsExactly(Map.entry("az", "1 kg"));
    }

    @Test
    void vendorCreatesProductsOnlyForTheirOwnShop() {
        AuthenticatedUser vendorUser = new AuthenticatedUser(UUID.randomUUID(), Role.VENDOR);
        when(vendors.findByOwnerId(vendorUser.id())).thenReturn(Optional.of(vendorA));
        when(categories.findById(category.getId())).thenReturn(Optional.of(category));
        when(products.existsBySlug("kibble")).thenReturn(false);
        when(variants.existsBySku("SKU-1")).thenReturn(false);
        when(products.save(any(Product.class))).thenAnswer(i -> i.getArgument(0));

        ProductDetail created = service.create(vendorUser, request(vendorB.getId()));

        assertThat(created.vendor().id()).isEqualTo(vendorA.getId());
    }

    @Test
    void duplicateSkuIsAConflictAndNothingIsAudited() {
        AuthenticatedUser admin = new AuthenticatedUser(UUID.randomUUID(), Role.ADMIN);
        when(categories.findById(category.getId())).thenReturn(Optional.of(category));
        when(vendors.findById(vendorA.getId())).thenReturn(Optional.of(vendorA));
        when(products.existsBySlug("kibble")).thenReturn(false);
        when(variants.existsBySku("SKU-1")).thenReturn(true);

        assertThatThrownBy(() -> service.create(admin, request(vendorA.getId())))
                .isInstanceOfSatisfying(ApiException.class, e -> assertThat(e.getStatus()).isEqualTo(HttpStatus.CONFLICT));
        verify(audit, never()).record(any(), any(), any(), any(), any());
    }

    @Test
    void vendorCannotSeeOrChangeAnotherVendorsProduct() {
        AuthenticatedUser vendorUser = new AuthenticatedUser(UUID.randomUUID(), Role.VENDOR);
        Product foreign = existingProduct(vendorB);
        when(vendors.findByOwnerId(vendorUser.id())).thenReturn(Optional.of(vendorA));
        when(products.findWithDetailsById(foreign.getId())).thenReturn(Optional.of(foreign));

        assertThatThrownBy(() -> service.get(vendorUser, foreign.getId()))
                .isInstanceOfSatisfying(ApiException.class, e -> assertThat(e.getStatus()).isEqualTo(HttpStatus.NOT_FOUND));
        assertThatThrownBy(() -> service.archive(vendorUser, foreign.getId())).isInstanceOf(ApiException.class);
        assertThat(foreign.getStatus()).isNotEqualTo(ProductStatus.ARCHIVED);
        verify(audit, never()).record(any(), any(), any(), any(), any());
    }

    @Test
    void archiveByOwnerChangesStatusAndWritesAudit() {
        AuthenticatedUser vendorUser = new AuthenticatedUser(UUID.randomUUID(), Role.VENDOR);
        Product own = existingProduct(vendorA);
        when(vendors.findByOwnerId(vendorUser.id())).thenReturn(Optional.of(vendorA));
        when(products.findWithDetailsById(own.getId())).thenReturn(Optional.of(own));

        service.archive(vendorUser, own.getId());

        assertThat(own.getStatus()).isEqualTo(ProductStatus.ARCHIVED);
        verify(audit).record(eq("PRODUCT_ARCHIVE"), eq("Product"), eq(own.getId()), any(), any());
    }

    @Test
    void lastVariantCannotBeDeleted() {
        AuthenticatedUser admin = new AuthenticatedUser(UUID.randomUUID(), Role.ADMIN);
        Product product = existingProduct(vendorA);
        when(products.findWithDetailsById(product.getId())).thenReturn(Optional.of(product));
        UUID variantId = product.getVariants().get(0).getId();

        assertThatThrownBy(() -> service.deleteVariant(admin, product.getId(), variantId))
                .isInstanceOfSatisfying(ApiException.class, e -> assertThat(e.getStatus()).isEqualTo(HttpStatus.CONFLICT));
    }

    @Test
    void changingStockInTheProductFormEntersTheStockHistory() {
        AuthenticatedUser admin = new AuthenticatedUser(UUID.randomUUID(), Role.ADMIN);
        Product product = existingProduct(vendorA);
        ProductVariant variant = product.getVariants().get(0);
        variant.setStock(10);
        when(products.findWithDetailsById(product.getId())).thenReturn(Optional.of(product));

        service.updateVariant(admin, product.getId(), variant.getId(), variantWithStock(4));
        service.updateVariant(admin, product.getId(), variant.getId(), variantWithStock(4));

        verify(stockHistory).record(admin, variant, -6, StockReason.PRODUCT_EDIT, null);
        verifyNoMoreInteractions(stockHistory);
    }

    private VariantRequest variantWithStock(int stock) {
        return new VariantRequest("SKU-1", null, new BigDecimal("9.90"), null, stock, null, null, true);
    }
}
