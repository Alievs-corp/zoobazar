package az.zoobazar.cart;

import az.zoobazar.common.BaseEntity;
import az.zoobazar.common.Money;
import az.zoobazar.vendor.Vendor;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.Optional;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "coupons")
public class Coupon extends BaseEntity {

    @Column(nullable = false, unique = true, length = 40)
    private String code;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private CouponType type;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal value;

    @Column(name = "min_order", precision = 12, scale = 2)
    private BigDecimal minOrder;

    @Column(name = "usage_limit")
    private Integer usageLimit;

    @Column(name = "used_count", nullable = false)
    private int usedCount;

    @Column(name = "valid_from")
    private Instant validFrom;

    @Column(name = "valid_to")
    private Instant validTo;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "vendor_id")
    private Vendor vendor;

    @Column(nullable = false)
    private boolean active = true;

    public Optional<String> rejection(BigDecimal eligibleSubtotal, Instant now) {
        if (!active) {
            return Optional.of("Coupon is not active");
        }
        if (validFrom != null && now.isBefore(validFrom)) {
            return Optional.of("Coupon is not valid yet");
        }
        if (validTo != null && now.isAfter(validTo)) {
            return Optional.of("Coupon has expired");
        }
        if (usageLimit != null && usedCount >= usageLimit) {
            return Optional.of("Coupon usage limit reached");
        }
        if (eligibleSubtotal.signum() <= 0) {
            return Optional.of("Coupon does not apply to the items in the cart");
        }
        if (minOrder != null && eligibleSubtotal.compareTo(minOrder) < 0) {
            return Optional.of("Order total is below the coupon minimum");
        }
        return Optional.empty();
    }

    public BigDecimal discountFor(BigDecimal eligibleSubtotal) {
        BigDecimal raw = type == CouponType.PERCENT
                ? Money.percent(eligibleSubtotal, value)
                : Money.of(value);
        return Money.min(raw, Money.of(eligibleSubtotal));
    }
}
