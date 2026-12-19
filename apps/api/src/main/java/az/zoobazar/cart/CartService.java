package az.zoobazar.cart;

import az.zoobazar.cart.CartDtos.CartItemResponse;
import az.zoobazar.cart.CartDtos.CartResponse;
import az.zoobazar.catalog.Product;
import az.zoobazar.catalog.ProductStatus;
import az.zoobazar.catalog.ProductVariant;
import az.zoobazar.catalog.ProductVariantRepository;
import az.zoobazar.common.ApiException;
import az.zoobazar.common.Money;
import az.zoobazar.common.Translations;
import az.zoobazar.user.UserRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CartService {

    public static final int MAX_LINE_QUANTITY = 20;

    private final CartRepository carts;
    private final ProductVariantRepository variants;
    private final CouponRepository coupons;
    private final UserRepository users;
    private final Clock clock;

    public CartService(
            CartRepository carts,
            ProductVariantRepository variants,
            CouponRepository coupons,
            UserRepository users,
            Clock clock) {
        this.carts = carts;
        this.variants = variants;
        this.coupons = coupons;
        this.users = users;
        this.clock = clock;
    }

    @Transactional
    public CartResponse get(UUID userId) {
        return view(loadOrCreate(userId));
    }

    @Transactional
    public CartResponse addItem(UUID userId, UUID variantId, int quantity) {
        Cart cart = loadOrCreate(userId);
        ProductVariant variant = variants.findById(variantId)
                .orElseThrow(() -> ApiException.notFound("Item not found"));
        Optional<CartItem> existing = cart.getItems().stream()
                .filter(i -> i.getVariant().getId().equals(variantId))
                .findFirst();
        int target = existing.map(i -> i.getQuantity() + quantity).orElse(quantity);
        requirePurchasable(variant, target);
        if (existing.isPresent()) {
            existing.get().setQuantity(target);
            existing.get().setUnitPrice(variant.getPrice());
        } else {
            CartItem item = new CartItem();
            item.setCart(cart);
            item.setVariant(variant);
            item.setQuantity(quantity);
            item.setUnitPrice(variant.getPrice());
            cart.getItems().add(item);
        }
        carts.flush();
        return view(cart);
    }

    @Transactional
    public CartResponse updateItem(UUID userId, UUID itemId, int quantity) {
        Cart cart = loadOrCreate(userId);
        CartItem item = findItem(cart, itemId);
        requirePurchasable(item.getVariant(), quantity);
        item.setQuantity(quantity);
        item.setUnitPrice(item.getVariant().getPrice());
        return view(cart);
    }

    @Transactional
    public CartResponse removeItem(UUID userId, UUID itemId) {
        Cart cart = loadOrCreate(userId);
        CartItem item = findItem(cart, itemId);
        cart.getItems().remove(item);
        return view(cart);
    }

    @Transactional
    public CartResponse applyCoupon(UUID userId, String code) {
        Cart cart = loadOrCreate(userId);
        Coupon coupon = coupons.findByCodeIgnoreCase(code.trim())
                .orElseThrow(() -> ApiException.badRequest("Coupon not found"));
        String rejection = PricingCalculator.couponRejection(lines(cart), coupon, clock.instant())
                .orElse(null);
        if (rejection != null) {
            throw ApiException.badRequest(rejection);
        }
        cart.setCouponCode(coupon.getCode());
        return view(cart);
    }

    @Transactional
    public CartResponse removeCoupon(UUID userId) {
        Cart cart = loadOrCreate(userId);
        cart.setCouponCode(null);
        return view(cart);
    }

    @Transactional
    public Cart loadOrCreate(UUID userId) {
        return carts.findByUserId(userId).orElseGet(() -> {
            Cart cart = new Cart();
            cart.setUser(users.getReferenceById(userId));
            return carts.save(cart);
        });
    }

    public List<PricingLine> lines(Cart cart) {
        return cart.getItems().stream()
                .map(i -> new PricingLine(
                        i.getVariant().getProduct().getVendor().getId(), i.getVariant().getPrice(), i.getQuantity()))
                .toList();
    }

    public Coupon couponOf(Cart cart) {
        if (cart.getCouponCode() == null) {
            return null;
        }
        return coupons.findByCodeIgnoreCase(cart.getCouponCode()).orElse(null);
    }

    public static boolean isPurchasable(ProductVariant variant) {
        return variant.isActive() && variant.getProduct().getStatus() == ProductStatus.ACTIVE;
    }

    private void requirePurchasable(ProductVariant variant, int quantity) {
        if (!isPurchasable(variant)) {
            throw ApiException.conflict("Item is no longer available");
        }
        if (quantity > variant.getStock()) {
            throw ApiException.conflict("Only " + variant.getStock() + " left in stock");
        }
    }

    private CartItem findItem(Cart cart, UUID itemId) {
        return cart.getItems().stream()
                .filter(i -> i.getId().equals(itemId))
                .findFirst()
                .orElseThrow(() -> ApiException.notFound("Cart item not found"));
    }

    private CartResponse view(Cart cart) {
        List<CartItemResponse> items = new ArrayList<>();
        int count = 0;
        for (CartItem item : cart.getItems()) {
            ProductVariant variant = item.getVariant();
            Product product = variant.getProduct();
            BigDecimal line = Money.of(variant.getPrice().multiply(BigDecimal.valueOf(item.getQuantity())));
            count += item.getQuantity();
            items.add(new CartItemResponse(
                    item.getId(),
                    variant.getId(),
                    product.getId(),
                    Translations.forRequest(product.getNameTranslations(), product.getName()),
                    product.getSlug(),
                    Translations.forRequest(variant.getNameTranslations(), variant.getName()),
                    variant.getSku(),
                    product.getImages().isEmpty() ? null : product.getImages().get(0),
                    Money.of(variant.getPrice()),
                    item.getQuantity(),
                    line,
                    variant.getStock(),
                    isPurchasable(variant) && item.getQuantity() <= variant.getStock()));
        }
        List<PricingLine> lines = lines(cart);
        Coupon coupon = couponOf(cart);
        String couponError = null;
        if (cart.getCouponCode() != null) {
            couponError = coupon == null
                    ? "Coupon not found"
                    : PricingCalculator.couponRejection(lines, coupon, clock.instant()).orElse(null);
        }
        PricingResult pricing = PricingCalculator.calculate(lines, coupon, null, clock.instant());
        return new CartResponse(
                cart.getId(),
                items,
                count,
                cart.getCouponCode(),
                couponError,
                pricing.subtotal(),
                pricing.discount(),
                pricing.total(),
                Money.CURRENCY);
    }
}
