package az.zoobazar.cart;

import java.math.BigDecimal;

public record PricingResult(BigDecimal subtotal, BigDecimal discount, BigDecimal deliveryFee, BigDecimal total) {
}
