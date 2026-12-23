package az.zoobazar.payment;

import java.math.BigDecimal;
import java.util.UUID;

public interface PaymentProvider {

    String code();

    PaymentMethod method();

    CheckoutSession createCheckout(CheckoutCommand command);

    CallbackResult verifyCallback(String data, String signature);

    RefundResult refund(RefundCommand command);

    record CheckoutCommand(
            UUID paymentId,
            String orderNumber,
            BigDecimal amount,
            String currency,
            String description,
            String idempotencyKey) {
    }

    record CheckoutSession(String providerReference, String redirectUrl, PaymentStatus status) {
    }

    record CallbackResult(
            String idempotencyKey, String providerReference, PaymentStatus status, BigDecimal amount) {
    }

    enum RefundStatus {
        PENDING,
        SUCCEEDED,
        FAILED
    }

    record RefundCommand(String providerReference, BigDecimal amount, String currency, String idempotencyKey) {
    }

    record RefundResult(String providerReference, RefundStatus status) {
    }
}
