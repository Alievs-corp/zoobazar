package az.zoobazar.payment;

import az.zoobazar.order.OrderPaymentStatus;
import az.zoobazar.order.OrderStatus;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public final class PaymentDtos {

    private PaymentDtos() {
    }

    public record CheckoutRequest(@NotNull PaymentMethod method, @NotNull UUID addressId, UUID zoneId) {
    }

    public record CheckoutResponse(
            UUID orderId,
            String orderNumber,
            OrderStatus orderStatus,
            OrderPaymentStatus paymentStatus,
            UUID paymentId,
            PaymentMethod method,
            String paymentUrl,
            BigDecimal total,
            String currency,
            Instant expiresAt) {
    }
}
