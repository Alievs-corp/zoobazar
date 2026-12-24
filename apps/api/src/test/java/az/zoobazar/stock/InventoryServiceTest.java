package az.zoobazar.stock;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.tuple;

import az.zoobazar.audit.AuditLog;
import az.zoobazar.audit.AuditLogRepository;
import az.zoobazar.audit.AuditService;
import az.zoobazar.catalog.Category;
import az.zoobazar.catalog.CategoryRepository;
import az.zoobazar.catalog.Product;
import az.zoobazar.catalog.ProductRepository;
import az.zoobazar.catalog.ProductStatus;
import az.zoobazar.catalog.ProductVariant;
import az.zoobazar.catalog.ProductVariantRepository;
import az.zoobazar.common.ApiException;
import az.zoobazar.config.JpaAuditingConfig;
import az.zoobazar.security.AuthenticatedUser;
import az.zoobazar.security.Role;
import az.zoobazar.stock.InventoryDtos.AdjustmentRequest;
import az.zoobazar.stock.InventoryDtos.InventoryItem;
import az.zoobazar.stock.InventoryDtos.InventorySummary;
import az.zoobazar.user.User;
import az.zoobazar.user.UserRepository;
import az.zoobazar.vendor.Vendor;
import az.zoobazar.vendor.VendorRepository;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.jackson.JacksonAutoConfiguration;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.ActiveProfiles;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@ActiveProfiles("test")
@Import({
    JpaAuditingConfig.class,
    JacksonAutoConfiguration.class,
    AuditService.class,
    StockHistory.class,
    InventoryService.class
})
class InventoryServiceTest {

    @Autowired
    private InventoryService inventory;

    @Autowired
    private ProductRepository products;

    @Autowired
    private ProductVariantRepository variants;

    @Autowired
    private CategoryRepository categories;

    @Autowired
    private VendorRepository vendors;

    @Autowired
    private UserRepository users;

    @Autowired
    private AuditLogRepository logs;

    private AuthenticatedUser staff;
    private AuthenticatedUser vendorA;
    private Category category;
    private ProductVariant kibble;
    private ProductVariant leash;
    private ProductVariant foreign;

    @BeforeEach
    void setUp() {
        User staffUser = user("+994500000001", "Aysel", Role.STAFF);
        User ownerA = user("+994500000002", "Owner A", Role.VENDOR);
        staff = new AuthenticatedUser(staffUser.getId(), Role.STAFF);
        vendorA = new AuthenticatedUser(ownerA.getId(), Role.VENDOR);
        category = new Category();
        category.setName("Dogs");
        category.setSlug("dogs");
        categories.save(category);
        Vendor shopA = vendor("Shop A", "shop-a", ownerA);
        Vendor shopB = vendor("Shop B", "shop-b", null);
        kibble = variant(shopA, "Dog Kibble", "KIB-1", 20, ProductStatus.ACTIVE);
        leash = variant(shopA, "Leash", "LEA-1", 5, ProductStatus.DRAFT);
        foreign = variant(shopB, "Cat Litter", "LIT-1", 0, ProductStatus.ACTIVE);
        variant(shopA, "Old Toy", "OLD-1", 0, ProductStatus.ARCHIVED);
        SecurityContextHolder.getContext()
                .setAuthentication(new UsernamePasswordAuthenticationToken(staff, null, List.of()));
    }

    @AfterEach
    void clearContext() {
        SecurityContextHolder.clearContext();
    }

    private User user(String phone, String name, Role role) {
        User user = new User();
        user.setPhone(phone);
        user.setName(name);
        user.setRole(role);
        return users.save(user);
    }

    private Vendor vendor(String name, String slug, User owner) {
        Vendor vendor = new Vendor();
        vendor.setName(name);
        vendor.setSlug(slug);
        vendor.setOwner(owner);
        return vendors.save(vendor);
    }

    private ProductVariant variant(Vendor vendor, String name, String sku, int stock, ProductStatus status) {
        Product product = new Product();
        product.setVendor(vendor);
        product.setCategory(category);
        product.setName(name);
        product.setSlug(sku.toLowerCase());
        product.setStatus(status);
        ProductVariant variant = new ProductVariant();
        variant.setSku(sku);
        variant.setPrice(new BigDecimal("5.00"));
        variant.setStock(stock);
        product.addVariant(variant);
        products.saveAndFlush(product);
        return variant;
    }

    private List<String> skus(AuthenticatedUser actor, String query, StockLevel level, String sort) {
        return inventory.list(actor, query, level, sort, 0, 20).content().stream().map(InventoryItem::sku).toList();
    }

    private static void assertStatus(ApiException exception, HttpStatus status) {
        assertThat(exception.getStatus()).isEqualTo(status);
    }

    private void assertRejected(AuthenticatedUser actor, UUID id, int delta, StockReason reason, String note, HttpStatus status) {
        assertThatThrownBy(() -> inventory.adjust(actor, id, new AdjustmentRequest(delta, reason, note)))
                .isInstanceOfSatisfying(ApiException.class, e -> assertStatus(e, status));
    }

    @Test
    void listsVariantsOfEveryShopForStaffWithoutArchivedProducts() {
        assertThat(skus(staff, null, null, "stock,asc")).containsExactly("LIT-1", "LEA-1", "KIB-1");
        assertThat(skus(staff, null, null, "stock,desc")).containsExactly("KIB-1", "LEA-1", "LIT-1");
        assertThat(skus(staff, null, null, "product,asc")).containsExactly("LIT-1", "KIB-1", "LEA-1");
    }

    @Test
    void searchesByProductNameAndSku() {
        assertThat(skus(staff, "kibble", null, null)).containsExactly("KIB-1");
        assertThat(skus(staff, "lea-1", null, null)).containsExactly("LEA-1");
        assertThat(skus(staff, "%", null, null)).isEmpty();
    }

    @Test
    void levelsFollowEachVariantsOwnThreshold() {
        assertThat(skus(staff, null, StockLevel.OUT, null)).containsExactly("LIT-1");
        assertThat(skus(staff, null, StockLevel.LOW, null)).containsExactly("LEA-1");
        assertThat(skus(staff, null, StockLevel.OK, null)).containsExactly("KIB-1");

        InventoryItem raised = inventory.setThreshold(staff, kibble.getId(), 20);

        assertThat(raised.level()).isEqualTo(StockLevel.LOW);
        assertThat(inventory.setThreshold(staff, leash.getId(), 0).level()).isEqualTo(StockLevel.OK);
        assertThat(inventory.summary(staff)).isEqualTo(new InventorySummary(3, 1, 1));
        assertThat(logs.findAll()).extracting(AuditLog::getAction).contains("STOCK_THRESHOLD_UPDATE");
    }

    @Test
    void vendorSeesAndChangesOnlyTheirOwnShop() {
        assertThat(skus(vendorA, null, null, "sku,asc")).containsExactly("KIB-1", "LEA-1");
        assertThat(inventory.summary(vendorA)).isEqualTo(new InventorySummary(2, 1, 0));
        assertRejected(vendorA, foreign.getId(), 1, StockReason.RECEIVED, null, HttpStatus.NOT_FOUND);
        assertThatThrownBy(() -> inventory.setThreshold(vendorA, foreign.getId(), 1)).isInstanceOf(ApiException.class);
        assertThatThrownBy(() -> inventory.history(vendorA, foreign.getId(), 0, 20)).isInstanceOf(ApiException.class);
    }

    @Test
    void adjustmentChangesStockWritesHistoryAndAudit() {
        InventoryItem after = inventory.adjust(staff, kibble.getId(), new AdjustmentRequest(-3, StockReason.DAMAGED, " torn bags "));

        assertThat(after.stock()).isEqualTo(17);
        variants.flush();
        assertThat(inventory.history(staff, kibble.getId(), 0, 20).content())
                .extracting("delta", "stockAfter", "reason", "note", "actorName")
                .containsExactly(tuple(-3, 17, StockReason.DAMAGED, "torn bags", "Aysel"));
        AuditLog log = logs.findAll().get(0);
        assertThat(log.getAction()).isEqualTo("STOCK_ADJUST");
        assertThat(log.getEntityId()).isEqualTo(kibble.getId());
        assertThat(log.getActorId()).isEqualTo(staff.id());
        assertThat(log.getBeforeJson()).contains("20");
        assertThat(log.getAfterJson()).contains("17").contains("DAMAGED");
    }

    @Test
    void stockNeverGoesBelowZeroAndNothingIsRecorded() {
        assertRejected(staff, leash.getId(), -6, StockReason.LOST, null, HttpStatus.CONFLICT);
        assertThat(inventory.history(staff, leash.getId(), 0, 20).content()).isEmpty();
        assertThat(logs.findAll()).isEmpty();
        assertThat(inventory.adjust(staff, leash.getId(), new AdjustmentRequest(-5, StockReason.LOST, null)).level())
                .isEqualTo(StockLevel.OUT);
    }

    @Test
    void reasonMustMatchTheDirection() {
        assertRejected(staff, leash.getId(), 0, StockReason.CORRECTION, null, HttpStatus.BAD_REQUEST);
        assertRejected(staff, leash.getId(), -1, StockReason.RECEIVED, null, HttpStatus.BAD_REQUEST);
        assertRejected(staff, leash.getId(), 1, StockReason.DAMAGED, null, HttpStatus.BAD_REQUEST);
        assertRejected(staff, leash.getId(), 1, StockReason.OTHER, " ", HttpStatus.BAD_REQUEST);
        assertRejected(staff, leash.getId(), 1, StockReason.PRODUCT_EDIT, null, HttpStatus.BAD_REQUEST);
    }

    @Test
    void unknownVariantIsNotFound() {
        assertRejected(staff, UUID.randomUUID(), 1, StockReason.RECEIVED, null, HttpStatus.NOT_FOUND);
    }
}
