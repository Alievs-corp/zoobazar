package az.zoobazar.payment;

import az.zoobazar.common.ApiException;
import org.springframework.stereotype.Component;

@Component
public class CashOnDeliveryProvider implements PaymentProvider {

    public static final String CODE = "COD";

    @Override
    public String code() {
        return CODE;
    }

    @Override
    public PaymentMethod method() {
        return PaymentMethod.CASH_ON_DELIVERY;
    }

    @Override
    public CheckoutSession createCheckout(CheckoutCommand command) {
        return new CheckoutSession("cod-" + command.paymentId(), null, PaymentStatus.PENDING);
    }

    @Override
    public CallbackResult verifyCallback(String data, String signature) {
        throw ApiException.badRequest("Cash on delivery has no provider callback");
    }

    @Override
    public RefundResult refund(RefundCommand command) {
        return new RefundResult("cod-refund-" + command.idempotencyKey(), RefundStatus.PENDING);
    }
}
