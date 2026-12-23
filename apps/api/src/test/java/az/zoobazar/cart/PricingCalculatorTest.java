package az.zoobazar.cart;

import static org.assertj.core.api.Assertions.assertThat;

import az.zoobazar.delivery.DeliveryZone;
import az.zoobazar.vendor.Vendor;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class PricingCalculatorTest {

    private static final Instant NOW = Instant.parse("2026-06-01T10:00:00Z");
    private static final UUID VENDOR_A = UUID.randomUUID();
    private static final UUID VENDOR_B = UUID.randomUUID();

    private static BigDecimal d(String value) {
        return new BigDecimal(value);
    }

    private static List<PricingLine> lines() {
        return List.of(new PricingLine(VENDOR_A, d("19.99"), 3), new PricingLine(VENDOR_B, d("5.50"), 2));
    }

    private static Coupon percent(String value) {
        Coupon coupon = new Coupon();
        coupon.setCode("P");
        coupon.setType(CouponType.PERCENT);
        coupon.setValue(d(value));
        return coupon;
    }

    private static Coupon fixed(String value) {
        Coupon coupon = new Coupon();
        coupon.setCode("F");
        coupon.setType(CouponType.FIXED);
        coupon.setValue(d(value));
        return coupon;
    }

    private static DeliveryZone zone(String fee, String freeThreshold) {
        DeliveryZone zone = new DeliveryZone();
        zone.setName("Baku");
        zone.setFee(d(fee));
        zone.setFreeThreshold(freeThreshold == null ? null : d(freeThreshold));
        return zone;
    }

    @Test
    void subtotalIsExactDecimalSum() {
        assertThat(PricingCalculator.subtotal(lines())).isEqualByComparingTo("70.97");
        assertThat(PricingCalculator.subtotal(List.of(new PricingLine(VENDOR_A, d("0.10"), 3))))
                .isEqualTo(d("0.30"));
    }

    @Test
    void percentDiscountRoundsHalfUpToTwoDecimals() {
        PricingResult result = PricingCalculator.calculate(lines(), percent("10"), null, NOW);
        assertThat(result.discount()).isEqualTo(d("7.10"));
        assertThat(result.total()).isEqualTo(d("63.87"));
    }

    @Test
    void fixedDiscountIsCappedAtSubtotal() {
        PricingResult result = PricingCalculator.calculate(lines(), fixed("100.00"), zone("3.00", null), NOW);
        assertThat(result.discount()).isEqualTo(d("70.97"));
        assertThat(result.total()).isEqualTo(d("3.00"));
    }

    @Test
    void deliveryIsFreeAtThresholdAfterDiscount() {
        PricingResult free = PricingCalculator.calculate(lines(), percent("10"), zone("3.00", "50.00"), NOW);
        assertThat(free.deliveryFee()).isEqualTo(d("0.00"));
        assertThat(free.total()).isEqualTo(d("63.87"));
        PricingResult paid = PricingCalculator.calculate(lines(), percent("50"), zone("3.00", "50.00"), NOW);
        assertThat(paid.deliveryFee()).isEqualTo(d("3.00"));
        assertThat(paid.total()).isEqualTo(d("38.48"));
    }

    @Test
    void emptyCartCostsNothing() {
        PricingResult result = PricingCalculator.calculate(List.of(), null, zone("3.00", null), NOW);
        assertThat(result.subtotal()).isEqualTo(d("0.00"));
        assertThat(result.deliveryFee()).isEqualTo(d("0.00"));
        assertThat(result.total()).isEqualTo(d("0.00"));
    }

    @Test
    void couponBelowMinimumOrderIsRejectedAndIgnored() {
        Coupon coupon = percent("10");
        coupon.setMinOrder(d("100.00"));
        assertThat(PricingCalculator.couponRejection(lines(), coupon, NOW)).isPresent();
        assertThat(PricingCalculator.calculate(lines(), coupon, null, NOW).discount()).isEqualTo(d("0.00"));
    }

    @Test
    void expiredNotYetValidInactiveAndExhaustedCouponsAreRejected() {
        Coupon expired = percent("10");
        expired.setValidTo(NOW.minusSeconds(1));
        Coupon future = percent("10");
        future.setValidFrom(NOW.plusSeconds(60));
        Coupon inactive = percent("10");
        inactive.setActive(false);
        Coupon exhausted = percent("10");
        exhausted.setUsageLimit(5);
        exhausted.setUsedCount(5);
        for (Coupon coupon : List.of(expired, future, inactive, exhausted)) {
            assertThat(PricingCalculator.couponRejection(lines(), coupon, NOW)).isPresent();
            assertThat(PricingCalculator.calculate(lines(), coupon, null, NOW).discount())
                    .isEqualTo(d("0.00"));
        }
    }

    @Test
    void vendorCouponOnlyDiscountsThatVendorsLines() {
        Vendor vendor = new Vendor();
        ReflectionIds.set(vendor, VENDOR_B);
        Coupon coupon = percent("50");
        coupon.setVendor(vendor);
        PricingResult result = PricingCalculator.calculate(lines(), coupon, null, NOW);
        assertThat(result.discount()).isEqualTo(d("5.50"));
        assertThat(result.total()).isEqualTo(d("65.47"));
    }

    @Test
    void vendorCouponWithoutMatchingLinesIsRejected() {
        Vendor vendor = new Vendor();
        Coupon coupon = percent("50");
        coupon.setVendor(vendor);
        assertThat(PricingCalculator.couponRejection(lines(), coupon, NOW)).isPresent();
    }
}
