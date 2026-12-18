package az.zoobazar.cart;

import az.zoobazar.common.Money;
import java.math.BigDecimal;
import java.util.UUID;

public record PricingLine(UUID vendorId, BigDecimal unitPrice, int quantity) {

    public BigDecimal lineTotal() {
        return Money.of(unitPrice.multiply(BigDecimal.valueOf(quantity)));
    }
}
