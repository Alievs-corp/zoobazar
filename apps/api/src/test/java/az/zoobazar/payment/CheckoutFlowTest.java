package az.zoobazar.payment;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import az.zoobazar.cart.CartDtos.CartResponse;
import az.zoobazar.cart.CartDtos.QuoteResponse;
import az.zoobazar.cart.CartService;
import az.zoobazar.cart.Coupon;
import az.zoobazar.cart.CouponRepository;
import az.zoobazar.cart.CouponType;
import az.zoobazar.cart.QuoteService;
import az.zoobazar.catalog.Category;
import az.zoobazar.catalog.CategoryRepository;
import az.zoobazar.catalog.Product;
import az.zoobazar.catalog.ProductRepository;
import az.zoobazar.catalog.ProductStatus;
import az.zoobazar.catalog.ProductVariant;
import az.zoobazar.catalog.ProductVariantRepository;
import az.zoobazar.common.ApiException;
import az.zoobazar.common.CacheStore;
import az.zoobazar.order.Order;
import az.zoobazar.order.OrderExpiryService;
import az.zoobazar.order.OrderPaymentStatus;
import az.zoobazar.order.OrderRepository;
import az.zoobazar.order.OrderStatus;
import az.zoobazar.payment.PaymentConfirmationService.Outcome;
import az.zoobazar.payment.PaymentDtos.CheckoutRequest;
import az.zoobazar.payment.PaymentDtos.CheckoutResponse;
import az.zoobazar.payment.PaymentProvider.CallbackResult;
import az.zoobazar.stock.StockService;
import az.zoobazar.user.Address;
import az.zoobazar.user.AddressRepository;
import az.zoobazar.user.User;
import az.zoobazar.user.UserRepository;
import az.zoobazar.vendor.Vendor;
import az.zoobazar.vendor.VendorRepository;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.ThreadLocalRandom;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest
@ActiveProfiles("test")
class CheckoutFlowTest {

    @Autowired
    private CheckoutService checkout;

    @Autowired
    private PaymentConfirmationService confirmation;

    @Autowired
    private CartService carts;

    @Autowired
    private QuoteService quotes;

    @Autowired
    private StockService stock;

    @Autowired
    private OrderExpiryService expiry;

    @Autowired
    private OrderRepository orders;

    @Autowired
    private PaymentRepository payments;

    @Autowired
    private ProductVariantRepository variants;

    @Autowired
    private ProductRepository products;

    @Autowired
    private CategoryRepository categories;

    @Autowired
    private VendorRepository vendors;

    @Autowired
    private UserRepository users;

    @Autowired
    private AddressRepository addresses;

    @Autowired
    private CouponRepository coupons;

    @MockBean
    private CacheStore cacheStore;

    private User user;
    private Address address;
    private Vendor vendor;
    private Category category;

    @BeforeEach
    void setUp() {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        user = new User();
        user.setPhone("+994" + (500000000L + ThreadLocalRandom.current().nextLong(400000000L)));
        users.save(user);
        address = new Address();
        address.setUser(user);
        address.setCity("Baku");
        address.setStreet("Nizami 1");
        addresses.save(address);
        vendor = new Vendor();
        vendor.setName("Shop " + suffix);
        vendor.setSlug("shop-" + suffix);
        vendor.setCommissionRate(new BigDecimal("10.00"));
        vendors.save(vendor);
        category = new Category();
        category.setName("Cat " + suffix);
        category.setSlug("cat-" + suffix);
        categories.save(category);
    }

    private ProductVariant variant(String price, int stock) {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        Product product = new Product();
        product.setVendor(vendor);
        product.setCategory(category);
        product.setName("Product " + suffix);
        product.setSlug("product-" + suffix);
        product.setStatus(ProductStatus.ACTIVE);
        ProductVariant variant = new ProductVariant();
        variant.setSku("SKU-" + suffix);
        variant.setPrice(new BigDecimal(price));
        variant.setStock(stock);
        product.addVariant(variant);
        products.save(product);
        return variant;
    }

    private int stockOf(ProductVariant variant) {
        return variants.findById(variant.getId()).orElseThrow().getStock();
    }

    private CheckoutResponse place(PaymentMethod method, String key) {
        return checkout.checkout(user.getId(), key, new CheckoutRequest(method, address.getId(), null));
    }

    private CallbackResult callback(CheckoutResponse response, PaymentStatus status) {
        Payment payment = payments.findById(response.paymentId()).orElseThrow();
        return new CallbackResult(payment.getIdempotencyKey(), "tx-" + response.orderNumber(), status, response.total());
    }

    @Test
    void cartTotalsAreComputedOnTheServer() {
        ProductVariant a = variant("19.99", 10);
        ProductVariant b = variant("5.50", 10);
        carts.addItem(user.getId(), a.getId(), 3);
        carts.addItem(user.getId(), a.getId(), 1);
        CartResponse cart = carts.addItem(user.getId(), b.getId(), 2);
        assertThat(cart.itemCount()).isEqualTo(6);
        assertThat(cart.subtotal()).isEqualByComparingTo("90.96");
        assertThat(cart.items().get(0).quantity()).isEqualTo(4);

        Coupon coupon = new Coupon();
        coupon.setCode("T" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        coupon.setType(CouponType.PERCENT);
        coupon.setValue(new BigDecimal("10"));
        coupons.save(coupon);
        CartResponse discounted = carts.applyCoupon(user.getId(), coupon.getCode().toLowerCase());
        assertThat(discounted.discount()).isEqualByComparingTo("9.10");
        assertThat(discounted.total()).isEqualByComparingTo("81.86");

        QuoteResponse quote = quotes.quote(user.getId(), null);
        assertThat(quote.total()).isEqualByComparingTo("81.86");
        assertThat(quote.issues()).isEmpty();

        CartResponse removed = carts.removeCoupon(user.getId());
        assertThat(removed.discount()).isEqualByComparingTo("0.00");
    }

    @Test
    void cartRejectsMoreThanAvailableStock() {
        ProductVariant a = variant("10.00", 2);
        assertThatThrownBy(() -> carts.addItem(user.getId(), a.getId(), 3))
                .isInstanceOfSatisfying(ApiException.class, e -> assertThat(e.getStatus()).isEqualTo(HttpStatus.CONFLICT));
    }

    @Test
    void cardCheckoutReservesStockAndCreatesPendingOrder() {
        ProductVariant a = variant("10.00", 5);
        carts.addItem(user.getId(), a.getId(), 2);

        CheckoutResponse response = place(PaymentMethod.CARD, "key-reserve-1");

        assertThat(response.orderStatus()).isEqualTo(OrderStatus.PENDING_PAYMENT);
        assertThat(response.paymentStatus()).isEqualTo(OrderPaymentStatus.UNPAID);
        assertThat(response.paymentUrl()).contains(response.paymentId().toString());
        assertThat(response.total()).isEqualByComparingTo("20.00");
        assertThat(response.expiresAt()).isAfter(Instant.now().plusSeconds(14 * 60));
        assertThat(stockOf(a)).isEqualTo(3);
        assertThat(carts.get(user.getId()).items()).isEmpty();
        Payment payment = payments.findById(response.paymentId()).orElseThrow();
        assertThat(payment.getStatus()).isEqualTo(PaymentStatus.PENDING);
        assertThat(payment.getAmount()).isEqualByComparingTo("20.00");
    }

    @Test
    void checkoutIsIdempotentOnTheKey() {
        ProductVariant a = variant("10.00", 5);
        carts.addItem(user.getId(), a.getId(), 2);
        CheckoutResponse first = place(PaymentMethod.CARD, "key-idem-0001");
        CheckoutResponse second = place(PaymentMethod.CARD, "key-idem-0001");
        assertThat(second.orderId()).isEqualTo(first.orderId());
        assertThat(second.paymentId()).isEqualTo(first.paymentId());
        assertThat(stockOf(a)).isEqualTo(3);
    }

    @Test
    void insufficientStockFailsAtomicallyAndKeepsTheCart() {
        ProductVariant plenty = variant("10.00", 5);
        ProductVariant scarce = variant("10.00", 1);
        carts.addItem(user.getId(), plenty.getId(), 2);
        carts.addItem(user.getId(), scarce.getId(), 1);
        stock.reserve(scarce.getId(), 1);

        assertThatThrownBy(() -> place(PaymentMethod.CARD, "key-short-001"))
                .isInstanceOfSatisfying(ApiException.class, e -> assertThat(e.getStatus()).isEqualTo(HttpStatus.CONFLICT));

        assertThat(stockOf(plenty)).isEqualTo(5);
        assertThat(carts.get(user.getId()).items()).hasSize(2);
        assertThat(orders.findByUserIdAndIdempotencyKey(user.getId(), "key-short-001")).isEmpty();
    }

    @Test
    void successfulCallbackMarksOrderPaidAndIsIdempotent() {
        ProductVariant a = variant("10.00", 5);
        carts.addItem(user.getId(), a.getId(), 2);
        CheckoutResponse response = place(PaymentMethod.CARD, "key-paid-0001");
        CallbackResult success = callback(response, PaymentStatus.SUCCEEDED);

        assertThat(confirmation.confirm(success)).isEqualTo(Outcome.APPLIED);
        assertThat(confirmation.confirm(success)).isEqualTo(Outcome.ALREADY_PROCESSED);
        assertThat(confirmation.confirm(callback(response, PaymentStatus.FAILED))).isEqualTo(Outcome.ALREADY_PROCESSED);

        Order order = orders.findById(response.orderId()).orElseThrow();
        assertThat(order.getStatus()).isEqualTo(OrderStatus.PAID);
        assertThat(order.getPaymentStatus()).isEqualTo(OrderPaymentStatus.PAID);
        assertThat(order.getExpiresAt()).isNull();
        Payment payment = payments.findById(response.paymentId()).orElseThrow();
        assertThat(payment.getStatus()).isEqualTo(PaymentStatus.SUCCEEDED);
        assertThat(payment.getProviderReference()).isEqualTo("tx-" + response.orderNumber());
        assertThat(stockOf(a)).isEqualTo(3);
    }

    @Test
    void failedCallbackCancelsOrderAndReleasesStock() {
        ProductVariant a = variant("10.00", 5);
        carts.addItem(user.getId(), a.getId(), 2);
        CheckoutResponse response = place(PaymentMethod.CARD, "key-fail-0001");
        assertThat(stockOf(a)).isEqualTo(3);

        assertThat(confirmation.confirm(callback(response, PaymentStatus.FAILED))).isEqualTo(Outcome.APPLIED);
        assertThat(confirmation.confirm(callback(response, PaymentStatus.FAILED))).isEqualTo(Outcome.ALREADY_PROCESSED);

        Order order = orders.findById(response.orderId()).orElseThrow();
        assertThat(order.getStatus()).isEqualTo(OrderStatus.CANCELLED);
        assertThat(order.getPaymentStatus()).isEqualTo(OrderPaymentStatus.FAILED);
        assertThat(stockOf(a)).isEqualTo(5);
    }

    @Test
    void callbackWithWrongAmountIsRefusedAndChangesNothing() {
        ProductVariant a = variant("10.00", 5);
        carts.addItem(user.getId(), a.getId(), 1);
        CheckoutResponse response = place(PaymentMethod.CARD, "key-amount-01");
        Payment payment = payments.findById(response.paymentId()).orElseThrow();
        CallbackResult wrong =
                new CallbackResult(payment.getIdempotencyKey(), "tx", PaymentStatus.SUCCEEDED, new BigDecimal("1.00"));
        assertThatThrownBy(() -> confirmation.confirm(wrong)).isInstanceOf(ApiException.class);
        assertThat(orders.findById(response.orderId()).orElseThrow().getStatus()).isEqualTo(OrderStatus.PENDING_PAYMENT);
    }

    @Test
    void pendingCallbackIsIgnoredAndUnknownPaymentIs404() {
        ProductVariant a = variant("10.00", 5);
        carts.addItem(user.getId(), a.getId(), 1);
        CheckoutResponse response = place(PaymentMethod.CARD, "key-pending-1");
        assertThat(confirmation.confirm(callback(response, PaymentStatus.PENDING))).isEqualTo(Outcome.IGNORED);
        assertThatThrownBy(() -> confirmation.confirm(
                        new CallbackResult("missing", "tx", PaymentStatus.SUCCEEDED, BigDecimal.ONE)))
                .isInstanceOfSatisfying(ApiException.class, e -> assertThat(e.getStatus()).isEqualTo(HttpStatus.NOT_FOUND));
    }

    @Test
    void unpaidOrdersExpireAndReleaseStock() {
        ProductVariant a = variant("10.00", 5);
        carts.addItem(user.getId(), a.getId(), 3);
        CheckoutResponse response = place(PaymentMethod.CARD, "key-expire-01");
        assertThat(stockOf(a)).isEqualTo(2);

        Order order = orders.findById(response.orderId()).orElseThrow();
        order.setExpiresAt(Instant.now().minusSeconds(60));
        orders.save(order);

        assertThat(expiry.expireDue()).isGreaterThanOrEqualTo(1);
        assertThat(expiry.expireDue()).isZero();

        Order expired = orders.findById(response.orderId()).orElseThrow();
        assertThat(expired.getStatus()).isEqualTo(OrderStatus.CANCELLED);
        assertThat(expired.getPaymentStatus()).isEqualTo(OrderPaymentStatus.EXPIRED);
        assertThat(payments.findById(response.paymentId()).orElseThrow().getStatus()).isEqualTo(PaymentStatus.EXPIRED);
        assertThat(stockOf(a)).isEqualTo(5);
    }

    @Test
    void orderBeforeItsDeadlineIsNotExpired() {
        ProductVariant a = variant("10.00", 5);
        carts.addItem(user.getId(), a.getId(), 1);
        CheckoutResponse response = place(PaymentMethod.CARD, "key-fresh-001");
        expiry.expireDue();
        assertThat(orders.findById(response.orderId()).orElseThrow().getStatus()).isEqualTo(OrderStatus.PENDING_PAYMENT);
        assertThat(stockOf(a)).isEqualTo(4);
    }

    @Test
    void lateSuccessAfterExpiryRequestsARefundInsteadOfReviving() {
        ProductVariant a = variant("10.00", 5);
        carts.addItem(user.getId(), a.getId(), 1);
        CheckoutResponse response = place(PaymentMethod.CARD, "key-late-0001");
        Order order = orders.findById(response.orderId()).orElseThrow();
        order.setExpiresAt(Instant.now().minusSeconds(60));
        orders.save(order);
        expiry.expireDue();

        Payment payment = payments.findById(response.paymentId()).orElseThrow();
        assertThat(payment.getStatus()).isEqualTo(PaymentStatus.EXPIRED);
        assertThat(confirmation.confirm(callback(response, PaymentStatus.SUCCEEDED))).isEqualTo(Outcome.APPLIED);
        assertThat(confirmation.confirm(callback(response, PaymentStatus.SUCCEEDED))).isEqualTo(Outcome.ALREADY_PROCESSED);

        Order refunded = orders.findById(response.orderId()).orElseThrow();
        assertThat(refunded.getStatus()).isEqualTo(OrderStatus.REFUND_REQUESTED);
        assertThat(refunded.getPaymentStatus()).isEqualTo(OrderPaymentStatus.PAID);
        assertThat(payments.findById(response.paymentId()).orElseThrow().getStatus()).isEqualTo(PaymentStatus.SUCCEEDED);
        assertThat(stockOf(a)).isEqualTo(5);
    }

    @Test
    void cashOnDeliverySkipsPaymentAndStartsProcessing() {
        ProductVariant a = variant("10.00", 5);
        carts.addItem(user.getId(), a.getId(), 2);
        CheckoutResponse response = place(PaymentMethod.CASH_ON_DELIVERY, "key-cod-00001");
        assertThat(response.orderStatus()).isEqualTo(OrderStatus.PROCESSING);
        assertThat(response.paymentStatus()).isEqualTo(OrderPaymentStatus.UNPAID);
        assertThat(response.paymentUrl()).isNull();
        assertThat(response.expiresAt()).isNull();
        assertThat(stockOf(a)).isEqualTo(3);
        expiry.expireDue();
        assertThat(orders.findById(response.orderId()).orElseThrow().getStatus()).isEqualTo(OrderStatus.PROCESSING);
    }

    @Test
    void emptyCartAndMissingAddressAreRejected() {
        assertThatThrownBy(() -> place(PaymentMethod.CARD, "key-empty-001")).isInstanceOf(ApiException.class);
        ProductVariant a = variant("10.00", 5);
        carts.addItem(user.getId(), a.getId(), 1);
        assertThatThrownBy(() -> checkout.checkout(
                        user.getId(), "key-noaddr-01", new CheckoutRequest(PaymentMethod.CARD, UUID.randomUUID(), null)))
                .isInstanceOf(ApiException.class);
        assertThat(stockOf(a)).isEqualTo(5);
    }

    @Test
    void concurrentReservationsNeverOversell() throws Exception {
        ProductVariant a = variant("10.00", 5);
        int threads = 12;
        ExecutorService pool = Executors.newFixedThreadPool(threads);
        CountDownLatch start = new CountDownLatch(1);
        AtomicInteger succeeded = new AtomicInteger();
        List<Future<?>> futures = new ArrayList<>();
        for (int i = 0; i < threads; i++) {
            futures.add(pool.submit(() -> {
                start.await();
                try {
                    stock.reserve(a.getId(), 1);
                    succeeded.incrementAndGet();
                } catch (ApiException e) {
                    assertThat(e.getStatus()).isEqualTo(HttpStatus.CONFLICT);
                }
                return null;
            }));
        }
        start.countDown();
        for (Future<?> future : futures) {
            future.get();
        }
        pool.shutdown();
        assertThat(succeeded.get()).isEqualTo(5);
        assertThat(stockOf(a)).isZero();
        stock.release(a.getId(), 5);
        assertThat(stockOf(a)).isEqualTo(5);
    }
}
