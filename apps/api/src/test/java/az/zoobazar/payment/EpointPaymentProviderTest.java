package az.zoobazar.payment;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import az.zoobazar.common.ApiException;
import az.zoobazar.payment.PaymentProvider.CallbackResult;
import az.zoobazar.payment.PaymentProvider.CheckoutCommand;
import az.zoobazar.payment.PaymentProvider.CheckoutSession;
import az.zoobazar.payment.PaymentProvider.RefundCommand;
import az.zoobazar.payment.PaymentProvider.RefundResult;
import az.zoobazar.payment.PaymentProvider.RefundStatus;
import az.zoobazar.support.TestProps;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.math.BigDecimal;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.web.client.RestClient;

class EpointPaymentProviderTest {

    private static final ObjectMapper JSON = new ObjectMapper();

    private EpointPaymentProvider live() {
        return new EpointPaymentProvider(TestProps.create(), JSON, RestClient.builder(), new MockEnvironment());
    }

    private EpointPaymentProvider sandbox() {
        return new EpointPaymentProvider(TestProps.sandbox(), JSON, RestClient.builder(), new MockEnvironment());
    }

    private static String data(String json) {
        return EpointSignature.encode(json);
    }

    @Test
    void sandboxCheckoutIsDeterministic() {
        UUID paymentId = UUID.randomUUID();
        CheckoutCommand command =
                new CheckoutCommand(paymentId, "ZB-1", new BigDecimal("10.00"), "AZN", "order", paymentId.toString());
        CheckoutSession first = sandbox().createCheckout(command);
        CheckoutSession second = sandbox().createCheckout(command);
        assertThat(first).isEqualTo(second);
        assertThat(first.providerReference()).isEqualTo("sandbox-" + paymentId);
        assertThat(first.redirectUrl()).endsWith(paymentId.toString());
        assertThat(first.status()).isEqualTo(PaymentStatus.PENDING);
    }

    @Test
    void sandboxRefundSucceedsDeterministically() {
        RefundResult result =
                sandbox().refund(new RefundCommand("tx", new BigDecimal("5.00"), "AZN", "refund-key"));
        assertThat(result).isEqualTo(new RefundResult("sandbox-refund-refund-key", RefundStatus.SUCCEEDED));
    }

    @Test
    void sandboxCannotBeEnabledInProduction() {
        MockEnvironment production = new MockEnvironment();
        production.setActiveProfiles("production");
        assertThatThrownBy(() -> new EpointPaymentProvider(TestProps.sandbox(), JSON, RestClient.builder(), production))
                .isInstanceOf(IllegalStateException.class);
    }

    @Test
    void validSignedCallbackIsParsed() {
        String json = "{\"order_id\":\"pay-1\",\"status\":\"success\",\"transaction\":\"te001\",\"amount\":\"12.50\"}";
        String data = data(json);
        CallbackResult result = live().verifyCallback(data, EpointSignature.sign("private", data));
        assertThat(result.idempotencyKey()).isEqualTo("pay-1");
        assertThat(result.providerReference()).isEqualTo("te001");
        assertThat(result.status()).isEqualTo(PaymentStatus.SUCCEEDED);
        assertThat(result.amount()).isEqualByComparingTo("12.50");
    }

    @Test
    void failureStatusesMapToFailedAndUnknownToPending() {
        for (String status : new String[] {"error", "server_error"}) {
            String data = data("{\"order_id\":\"p\",\"status\":\"" + status + "\"}");
            assertThat(live().verifyCallback(data, EpointSignature.sign("private", data)).status())
                    .isEqualTo(PaymentStatus.FAILED);
        }
        String pending = data("{\"order_id\":\"p\",\"status\":\"new\"}");
        assertThat(live().verifyCallback(pending, EpointSignature.sign("private", pending)).status())
                .isEqualTo(PaymentStatus.PENDING);
    }

    @Test
    void badSignatureIsRejected() {
        String data = data("{\"order_id\":\"p\",\"status\":\"success\"}");
        assertThatThrownBy(() -> live().verifyCallback(data, "forged"))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("signature");
        assertThatThrownBy(() -> live().verifyCallback(data, EpointSignature.sign("other-key", data)))
                .isInstanceOf(ApiException.class);
    }

    @Test
    void tamperedDataFailsVerification() {
        String original = data("{\"order_id\":\"p\",\"status\":\"error\"}");
        String signature = EpointSignature.sign("private", original);
        String tampered = data("{\"order_id\":\"p\",\"status\":\"success\"}");
        assertThatThrownBy(() -> live().verifyCallback(tampered, signature)).isInstanceOf(ApiException.class);
    }

    @Test
    void signatureIsBase64OfRawSha1WithKeyOnBothSides() {
        assertThat(EpointSignature.sign("k", "d")).isNotEqualTo(EpointSignature.sign("k2", "d"));
        assertThat(java.util.Base64.getDecoder().decode(EpointSignature.sign("k", "d"))).hasSize(20);
    }
}
