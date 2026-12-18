package az.zoobazar.cart;

import az.zoobazar.cart.CartDtos.QuoteResponse;
import az.zoobazar.common.ApiException;
import az.zoobazar.common.Money;
import az.zoobazar.delivery.DeliveryZone;
import az.zoobazar.delivery.DeliveryZoneRepository;
import java.time.Clock;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class QuoteService {

    private final CartService carts;
    private final DeliveryZoneRepository zones;
    private final Clock clock;

    public QuoteService(CartService carts, DeliveryZoneRepository zones, Clock clock) {
        this.carts = carts;
        this.zones = zones;
        this.clock = clock;
    }

    @Transactional
    public QuoteResponse quote(UUID userId, UUID zoneId) {
        Cart cart = carts.loadOrCreate(userId);
        DeliveryZone zone = resolveZone(zoneId);
        List<PricingLine> lines = carts.lines(cart);
        Coupon coupon = carts.couponOf(cart);
        List<String> issues = new ArrayList<>();
        int count = 0;
        for (CartItem item : cart.getItems()) {
            count += item.getQuantity();
            if (!CartService.isPurchasable(item.getVariant())) {
                issues.add(item.getVariant().getSku() + " is no longer available");
            } else if (item.getQuantity() > item.getVariant().getStock()) {
                issues.add(item.getVariant().getSku() + " has only " + item.getVariant().getStock() + " left");
            }
        }
        String couponError = null;
        if (cart.getCouponCode() != null) {
            couponError = coupon == null
                    ? "Coupon not found"
                    : PricingCalculator.couponRejection(lines, coupon, clock.instant()).orElse(null);
        }
        PricingResult pricing = PricingCalculator.calculate(lines, coupon, zone, clock.instant());
        return new QuoteResponse(
                pricing.subtotal(),
                pricing.discount(),
                pricing.deliveryFee(),
                pricing.total(),
                Money.CURRENCY,
                cart.getCouponCode(),
                couponError,
                zone == null ? null : zone.getId(),
                count,
                issues);
    }

    public DeliveryZone resolveZone(UUID zoneId) {
        if (zoneId == null) {
            return zones.findFirstByActiveTrueOrderByFeeAsc().orElse(null);
        }
        return zones.findByIdAndActiveTrue(zoneId).orElseThrow(() -> ApiException.badRequest("Delivery zone not found"));
    }
}
