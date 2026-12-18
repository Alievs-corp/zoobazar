package az.zoobazar.cart;

import az.zoobazar.common.Money;
import az.zoobazar.delivery.DeliveryZone;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

public final class PricingCalculator {

    private PricingCalculator() {
    }

    public static BigDecimal subtotal(List<PricingLine> lines) {
        return lines.stream().map(PricingLine::lineTotal).reduce(Money.zero(), BigDecimal::add);
    }

    public static BigDecimal eligibleSubtotal(List<PricingLine> lines, Coupon coupon) {
        if (coupon.getVendor() == null) {
            return subtotal(lines);
        }
        return lines.stream()
                .filter(l -> coupon.getVendor().getId().equals(l.vendorId()))
                .map(PricingLine::lineTotal)
                .reduce(Money.zero(), BigDecimal::add);
    }

    public static Optional<String> couponRejection(List<PricingLine> lines, Coupon coupon, Instant now) {
        return coupon.rejection(eligibleSubtotal(lines, coupon), now);
    }

    public static PricingResult calculate(List<PricingLine> lines, Coupon coupon, DeliveryZone zone, Instant now) {
        BigDecimal subtotal = subtotal(lines);
        BigDecimal discount = Money.zero();
        if (coupon != null && couponRejection(lines, coupon, now).isEmpty()) {
            discount = Money.min(coupon.discountFor(eligibleSubtotal(lines, coupon)), subtotal);
        }
        BigDecimal discounted = subtotal.subtract(discount);
        BigDecimal deliveryFee = deliveryFee(zone, discounted, lines.isEmpty());
        return new PricingResult(subtotal, discount, deliveryFee, discounted.add(deliveryFee));
    }

    static BigDecimal deliveryFee(DeliveryZone zone, BigDecimal discountedSubtotal, boolean empty) {
        if (zone == null || empty) {
            return Money.zero();
        }
        if (zone.getFreeThreshold() != null && discountedSubtotal.compareTo(zone.getFreeThreshold()) >= 0) {
            return Money.zero();
        }
        return Money.of(zone.getFee());
    }
}
