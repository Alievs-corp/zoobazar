package az.zoobazar.payment;

import az.zoobazar.cart.Cart;
import az.zoobazar.cart.CartItem;
import az.zoobazar.cart.CartService;
import az.zoobazar.cart.Coupon;
import az.zoobazar.cart.CouponRepository;
import az.zoobazar.cart.PricingCalculator;
import az.zoobazar.cart.PricingLine;
import az.zoobazar.cart.PricingResult;
import az.zoobazar.cart.QuoteService;
import az.zoobazar.catalog.Product;
import az.zoobazar.catalog.ProductVariant;
import az.zoobazar.common.ApiException;
import az.zoobazar.common.Money;
import az.zoobazar.delivery.DeliveryZone;
import az.zoobazar.order.Order;
import az.zoobazar.order.OrderItem;
import az.zoobazar.order.OrderPaymentStatus;
import az.zoobazar.order.OrderRepository;
import az.zoobazar.order.OrderStateMachine;
import az.zoobazar.order.OrderStatus;
import az.zoobazar.order.SubOrder;
import az.zoobazar.payment.PaymentDtos.CheckoutRequest;
import az.zoobazar.payment.PaymentDtos.CheckoutResponse;
import az.zoobazar.payment.PaymentProvider.CheckoutCommand;
import az.zoobazar.payment.PaymentProvider.CheckoutSession;
import az.zoobazar.config.AppProperties;
import az.zoobazar.stock.StockService;
import az.zoobazar.user.Address;
import az.zoobazar.user.AddressRepository;
import az.zoobazar.user.UserRepository;
import az.zoobazar.vendor.Vendor;
import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CheckoutService {

    private static final String NUMBER_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final DateTimeFormatter NUMBER_DATE = DateTimeFormatter.ofPattern("yyyyMMdd").withZone(ZoneOffset.UTC);

    private final CartService carts;
    private final QuoteService quotes;
    private final CouponRepository coupons;
    private final OrderRepository orders;
    private final PaymentRepository payments;
    private final PaymentProviders providers;
    private final StockService stock;
    private final UserRepository users;
    private final AddressRepository addresses;
    private final AppProperties properties;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();

    public CheckoutService(
            CartService carts,
            QuoteService quotes,
            CouponRepository coupons,
            OrderRepository orders,
            PaymentRepository payments,
            PaymentProviders providers,
            StockService stock,
            UserRepository users,
            AddressRepository addresses,
            AppProperties properties,
            Clock clock) {
        this.carts = carts;
        this.quotes = quotes;
        this.coupons = coupons;
        this.orders = orders;
        this.payments = payments;
        this.providers = providers;
        this.stock = stock;
        this.users = users;
        this.addresses = addresses;
        this.properties = properties;
        this.clock = clock;
    }

    @Transactional
    public CheckoutResponse checkout(UUID userId, String idempotencyKey, CheckoutRequest request) {
        var existing = orders.findByUserIdAndIdempotencyKey(userId, idempotencyKey);
        if (existing.isPresent()) {
            return response(existing.get(), payments.findFirstByOrderIdOrderByCreatedAtDesc(existing.get().getId()).orElse(null));
        }
        Cart cart = carts.loadOrCreate(userId);
        if (cart.getItems().isEmpty()) {
            throw ApiException.badRequest("Cart is empty");
        }
        Address address = addresses.findByIdAndUserId(request.addressId(), userId)
                .orElseThrow(() -> ApiException.badRequest("Address not found"));
        DeliveryZone zone = quotes.resolveZone(request.zoneId());
        Instant now = clock.instant();
        for (CartItem item : cart.getItems()) {
            if (!CartService.isPurchasable(item.getVariant())) {
                throw ApiException.conflict(item.getVariant().getSku() + " is no longer available");
            }
        }
        List<PricingLine> lines = carts.lines(cart);
        Coupon coupon = carts.couponOf(cart);
        if (cart.getCouponCode() != null) {
            String rejection = coupon == null
                    ? "Coupon not found"
                    : PricingCalculator.couponRejection(lines, coupon, now).orElse(null);
            if (rejection != null) {
                throw ApiException.badRequest(rejection);
            }
        }
        PricingResult pricing = PricingCalculator.calculate(lines, coupon, zone, now);

        cart.getItems().stream()
                .sorted(Comparator.comparing(i -> i.getVariant().getId()))
                .forEach(i -> stock.reserve(i.getVariant().getId(), i.getQuantity()));
        if (coupon != null && coupons.consume(coupon.getId()) == 0) {
            throw ApiException.conflict("Coupon usage limit reached");
        }

        PaymentMethod method = request.method();
        Order order = buildOrder(userId, idempotencyKey, method, address, pricing, coupon, cart, now);
        orders.save(order);

        PaymentProvider provider = providers.forMethod(method);
        Payment payment = new Payment();
        payment.setOrder(order);
        payment.setMethod(method);
        payment.setProvider(provider.code());
        payment.setAmount(pricing.total());
        payment.setCurrency(Money.CURRENCY);
        payment.setIdempotencyKey(payment.getId().toString());
        CheckoutSession session = provider.createCheckout(new CheckoutCommand(
                payment.getId(),
                order.getNumber(),
                pricing.total(),
                Money.CURRENCY,
                "ZooBazar order " + order.getNumber(),
                payment.getIdempotencyKey()));
        payment.setProviderReference(session.providerReference());
        payment.setCheckoutUrl(session.redirectUrl());
        payment.setStatus(session.status());
        payments.save(payment);

        if (method == PaymentMethod.CASH_ON_DELIVERY) {
            OrderStateMachine.assertTransition(order.getStatus(), OrderStatus.PROCESSING, method);
            order.setStatus(OrderStatus.PROCESSING);
            order.setExpiresAt(null);
        }
        cart.getItems().clear();
        cart.setCouponCode(null);
        return response(order, payment);
    }

    private Order buildOrder(
            UUID userId,
            String idempotencyKey,
            PaymentMethod method,
            Address address,
            PricingResult pricing,
            Coupon coupon,
            Cart cart,
            Instant now) {
        Order order = new Order();
        order.setUser(users.getReferenceById(userId));
        order.setNumber(nextNumber(now));
        order.setPaymentMethod(method);
        order.setAddressSnapshot(address.snapshot());
        order.setSubtotal(pricing.subtotal());
        order.setDiscount(pricing.discount());
        order.setDeliveryFee(pricing.deliveryFee());
        order.setTotal(pricing.total());
        order.setCouponCode(coupon == null ? null : coupon.getCode());
        order.setIdempotencyKey(idempotencyKey);
        order.setExpiresAt(method == PaymentMethod.CARD ? now.plus(properties.payment().unpaidTtl()) : null);

        Map<UUID, SubOrder> byVendor = new LinkedHashMap<>();
        for (CartItem item : cart.getItems()) {
            ProductVariant variant = item.getVariant();
            Product product = variant.getProduct();
            Vendor vendor = product.getVendor();
            SubOrder subOrder = byVendor.computeIfAbsent(vendor.getId(), id -> {
                SubOrder created = new SubOrder();
                created.setVendor(vendor);
                created.setSubtotal(Money.zero());
                created.setCommission(Money.zero());
                created.setPayoutAmount(Money.zero());
                order.addSubOrder(created);
                return created;
            });
            OrderItem orderItem = new OrderItem();
            orderItem.setVariant(variant);
            orderItem.setProductName(product.getName());
            orderItem.setVariantName(variant.getName());
            orderItem.setSku(variant.getSku());
            orderItem.setUnitPrice(Money.of(variant.getPrice()));
            orderItem.setQuantity(item.getQuantity());
            orderItem.setLineTotal(Money.of(variant.getPrice().multiply(BigDecimal.valueOf(item.getQuantity()))));
            subOrder.addItem(orderItem);
            subOrder.setSubtotal(subOrder.getSubtotal().add(orderItem.getLineTotal()));
        }
        for (SubOrder subOrder : byVendor.values()) {
            BigDecimal commission = Money.percent(subOrder.getSubtotal(), subOrder.getVendor().getCommissionRate());
            subOrder.setCommission(commission);
            subOrder.setPayoutAmount(subOrder.getSubtotal().subtract(commission));
        }
        return order;
    }

    private String nextNumber(Instant now) {
        String number;
        do {
            StringBuilder suffix = new StringBuilder();
            for (int i = 0; i < 6; i++) {
                suffix.append(NUMBER_ALPHABET.charAt(random.nextInt(NUMBER_ALPHABET.length())));
            }
            number = "ZB-" + NUMBER_DATE.format(now) + "-" + suffix;
        } while (orders.existsByNumber(number));
        return number;
    }

    private CheckoutResponse response(Order order, Payment payment) {
        return new CheckoutResponse(
                order.getId(),
                order.getNumber(),
                order.getStatus(),
                order.getPaymentStatus(),
                payment == null ? null : payment.getId(),
                order.getPaymentMethod(),
                payment == null ? null : payment.getCheckoutUrl(),
                order.getTotal(),
                Money.CURRENCY,
                order.getExpiresAt());
    }
}
