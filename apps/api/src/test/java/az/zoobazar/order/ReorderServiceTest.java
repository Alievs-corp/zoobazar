package az.zoobazar.order;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import az.zoobazar.catalog.Category;
import az.zoobazar.catalog.CategoryRepository;
import az.zoobazar.catalog.Product;
import az.zoobazar.catalog.ProductRepository;
import az.zoobazar.catalog.ProductStatus;
import az.zoobazar.catalog.ProductVariant;
import az.zoobazar.common.ApiException;
import az.zoobazar.config.JpaAuditingConfig;
import az.zoobazar.order.OrderDtos.OrderResponse;
import az.zoobazar.order.ReorderDtos.ReorderAvailability;
import az.zoobazar.order.ReorderDtos.ReorderLine;
import az.zoobazar.order.ReorderDtos.ReorderProduct;
import az.zoobazar.payment.PaymentMethod;
import az.zoobazar.user.User;
import az.zoobazar.user.UserRepository;
import az.zoobazar.vendor.Vendor;
import az.zoobazar.vendor.VendorRepository;
import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.boot.test.autoconfigure.orm.jpa.TestEntityManager;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@ActiveProfiles("test")
@Import({JpaAuditingConfig.class, ReorderService.class, OrderService.class})
class ReorderServiceTest {

    private static final Instant OLD = Instant.parse("2026-10-01T09:00:00Z");
    private static final Instant RECENT = Instant.parse("2026-11-01T09:00:00Z");

    @Autowired
    private ReorderService service;

    @Autowired
    private OrderService orderService;

    @Autowired
    private OrderRepository orders;

    @Autowired
    private ProductRepository products;

    @Autowired
    private CategoryRepository categories;

    @Autowired
    private VendorRepository vendors;

    @Autowired
    private UserRepository users;

    @Autowired
    private TestEntityManager em;

    @Autowired
    private JdbcTemplate jdbc;

    @MockBean
    private OrderLifecycleService lifecycle;

    private User shopper;
    private Vendor vendor;
    private Category category;
    private ProductVariant kibble;
    private ProductVariant leash;

    @BeforeEach
    void setUp() {
        shopper = user("+994501110001");
        vendor = new Vendor();
        vendor.setName("Shop");
        vendor.setSlug("shop");
        vendors.save(vendor);
        category = new Category();
        category.setName("Dogs");
        category.setSlug("dogs");
        categories.save(category);
        kibble = variant("kibble", "20.00", 10);
        leash = variant("leash", "12.00", 3);
    }

    @Test
    void anOrderComesBackWithCurrentPricesAndOldOnes() {
        Order order = order(shopper, OrderStatus.DELIVERED, OLD, item(kibble, "18.00", 2), item(leash, "12.00", 1));

        List<ReorderLine> lines = service.reorder(shopper.getId(), order.getId());

        assertThat(lines).extracting(ReorderLine::variantId).containsExactlyInAnyOrder(kibble.getId(), leash.getId());
        ReorderLine line = find(lines, "kibble");
        assertThat(line.price()).isEqualByComparingTo("20.00");
        assertThat(line.previousPrice()).isEqualByComparingTo("18.00");
        assertThat(line.quantity()).isEqualTo(2);
        assertThat(line.stock()).isEqualTo(10);
        assertThat(line.slug()).isEqualTo("kibble");
        assertThat(line.imageUrl()).isEqualTo("https://img.test/kibble.png");
        assertThat(line.availability()).isEqualTo(ReorderAvailability.AVAILABLE);
    }

    @Test
    void itemsThatCannotBeBoughtAreFlagged() {
        ProductVariant archived = variant("archived", "5.00", 9);
        archived.getProduct().setStatus(ProductStatus.ARCHIVED);
        ProductVariant inactive = variant("inactive", "5.00", 9);
        inactive.setActive(false);
        leash.setStock(0);
        OrderItem deleted = item(kibble, "7.00", 1);
        deleted.setVariant(null);
        deleted.setProductName("deleted");
        Order order = order(shopper, OrderStatus.DELIVERED, OLD,
                item(archived, "5.00", 1), item(inactive, "5.00", 1), item(leash, "12.00", 1), deleted);

        List<ReorderLine> lines = service.reorder(shopper.getId(), order.getId());

        assertThat(find(lines, "archived").availability()).isEqualTo(ReorderAvailability.UNAVAILABLE);
        assertThat(find(lines, "inactive").availability()).isEqualTo(ReorderAvailability.UNAVAILABLE);
        assertThat(find(lines, "leash").availability()).isEqualTo(ReorderAvailability.OUT_OF_STOCK);
        ReorderLine gone = find(lines, "deleted");
        assertThat(gone.availability()).isEqualTo(ReorderAvailability.UNAVAILABLE);
        assertThat(gone.variantId()).isNull();
        assertThat(gone.price()).isNull();
        assertThat(gone.stock()).isZero();
    }

    @Test
    void someoneElsesOrderIsNotFound() {
        Order order = order(user("+994501110002"), OrderStatus.DELIVERED, OLD, item(kibble, "18.00", 1));

        assertThatThrownBy(() -> service.reorder(shopper.getId(), order.getId()))
                .isInstanceOfSatisfying(ApiException.class, e -> assertThat(e.getStatus()).isEqualTo(HttpStatus.NOT_FOUND));
    }

    @Test
    void productsAreListedOnceWithTheLatestPurchaseFirst() {
        order(shopper, OrderStatus.COMPLETED, OLD, item(kibble, "15.00", 4), item(leash, "12.00", 1));
        order(shopper, OrderStatus.PROCESSING, RECENT, item(kibble, "18.00", 2));

        List<ReorderProduct> result = service.products(shopper.getId());

        assertThat(result).extracting(p -> p.item().name()).containsExactly("kibble", "leash");
        assertThat(result.get(0).lastOrderedAt()).isEqualTo(RECENT);
        assertThat(result.get(0).item().previousPrice()).isEqualByComparingTo("18.00");
        assertThat(result.get(0).item().quantity()).isEqualTo(1);
    }

    @Test
    void onlyThingsReallyBoughtByTheShopperAreListed() {
        order(shopper, OrderStatus.PENDING_PAYMENT, RECENT, item(kibble, "18.00", 1));
        order(shopper, OrderStatus.CANCELLED, RECENT, item(kibble, "18.00", 1));
        order(user("+994501110002"), OrderStatus.DELIVERED, RECENT, item(leash, "12.00", 1));

        assertThat(service.products(shopper.getId())).isEmpty();
    }

    @Test
    void theOrderListAndDetailCarryTheItems() {
        Order order = order(shopper, OrderStatus.DELIVERED, OLD, item(kibble, "18.00", 2), item(leash, "12.00", 1));

        assertThat(orderService.list(shopper.getId(), 0, 20).content())
                .singleElement()
                .satisfies(summary -> assertThat(summary.itemCount()).isEqualTo(3));
        OrderResponse detail = orderService.get(shopper.getId(), order.getId());
        assertThat(detail.itemCount()).isEqualTo(3);
        assertThat(detail.items()).hasSize(2).anySatisfy(item -> {
            assertThat(item.name()).isEqualTo("kibble");
            assertThat(item.slug()).isEqualTo("kibble");
            assertThat(item.productId()).isEqualTo(kibble.getProduct().getId());
            assertThat(item.imageUrl()).isEqualTo("https://img.test/kibble.png");
        });
    }

    private static ReorderLine find(List<ReorderLine> lines, String name) {
        return lines.stream().filter(line -> line.name().equals(name)).findFirst().orElseThrow();
    }

    private User user(String phone) {
        User user = new User();
        user.setPhone(phone);
        return users.save(user);
    }

    private ProductVariant variant(String name, String price, int stock) {
        Product product = new Product();
        product.setVendor(vendor);
        product.setCategory(category);
        product.setName(name);
        product.setSlug(name);
        product.setImages(List.of("https://img.test/" + name + ".png"));
        product.setStatus(ProductStatus.ACTIVE);
        ProductVariant variant = new ProductVariant();
        variant.setSku("SKU-" + name);
        variant.setPrice(new BigDecimal(price));
        variant.setStock(stock);
        product.addVariant(variant);
        products.save(product);
        return variant;
    }

    private static OrderItem item(ProductVariant variant, String unitPrice, int quantity) {
        OrderItem item = new OrderItem();
        item.setVariant(variant);
        item.setProductName(variant.getProduct().getName());
        item.setSku(variant.getSku());
        item.setUnitPrice(new BigDecimal(unitPrice));
        item.setQuantity(quantity);
        item.setLineTotal(new BigDecimal(unitPrice).multiply(BigDecimal.valueOf(quantity)));
        return item;
    }

    private Order order(User owner, OrderStatus status, Instant createdAt, OrderItem... items) {
        SubOrder subOrder = new SubOrder();
        subOrder.setVendor(vendor);
        subOrder.setSubtotal(BigDecimal.TEN);
        subOrder.setCommission(BigDecimal.ONE);
        subOrder.setPayoutAmount(BigDecimal.TEN);
        for (OrderItem item : items) {
            subOrder.addItem(item);
        }
        Order order = new Order();
        order.setUser(owner);
        order.setNumber("ZB-" + UUID.randomUUID().toString().substring(0, 8));
        order.setStatus(status);
        order.setPaymentMethod(PaymentMethod.CASH_ON_DELIVERY);
        order.setSubtotal(BigDecimal.TEN);
        order.setDiscount(BigDecimal.ZERO);
        order.setDeliveryFee(BigDecimal.ZERO);
        order.setTotal(BigDecimal.TEN);
        order.setIdempotencyKey(UUID.randomUUID().toString());
        order.addSubOrder(subOrder);
        orders.saveAndFlush(order);
        jdbc.update("update orders set created_at = ? where id = ?", Timestamp.from(createdAt), order.getId());
        em.clear();
        return order;
    }
}
