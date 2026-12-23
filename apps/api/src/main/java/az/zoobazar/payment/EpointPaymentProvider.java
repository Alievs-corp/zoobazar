package az.zoobazar.payment;

import az.zoobazar.common.ApiException;
import az.zoobazar.config.AppProperties;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

@Component
public class EpointPaymentProvider implements PaymentProvider {

    public static final String CODE = "EPOINT";

    private final AppProperties.Epoint settings;
    private final ObjectMapper json;
    private final RestClient http;
    private final boolean sandbox;

    public EpointPaymentProvider(
            AppProperties properties, ObjectMapper json, RestClient.Builder builder, Environment environment) {
        this.settings = properties.payment().epoint();
        this.json = json;
        this.http = builder.build();
        if (settings.sandbox() && environment.acceptsProfiles(Profiles.of("production", "staging"))) {
            throw new IllegalStateException("Epoint sandbox cannot be enabled in staging or production");
        }
        this.sandbox = settings.sandbox();
    }

    @Override
    public String code() {
        return CODE;
    }

    @Override
    public PaymentMethod method() {
        return PaymentMethod.CARD;
    }

    @Override
    public CheckoutSession createCheckout(CheckoutCommand command) {
        if (sandbox) {
            return new CheckoutSession(
                    "sandbox-" + command.paymentId(),
                    "https://sandbox.epoint.local/checkout/" + command.paymentId(),
                    PaymentStatus.PENDING);
        }
        requireConfigured();
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("public_key", settings.publicKey());
        payload.put("amount", command.amount().toPlainString());
        payload.put("currency", command.currency());
        payload.put("language", "az");
        payload.put("order_id", command.idempotencyKey());
        payload.put("description", command.description());
        payload.put("success_redirect_url", settings.successUrl());
        payload.put("error_redirect_url", settings.errorUrl());
        payload.put("result_url", settings.resultUrl());
        JsonNode answer = call("/api/1/request", payload);
        if (!"success".equals(text(answer, "status")) || text(answer, "redirect_url") == null) {
            throw ApiException.unavailable("Payment provider refused the checkout");
        }
        return new CheckoutSession(text(answer, "transaction"), text(answer, "redirect_url"), PaymentStatus.PENDING);
    }

    @Override
    public CallbackResult verifyCallback(String data, String signature) {
        if (isBlank(data)) {
            throw ApiException.badRequest("Missing callback data");
        }
        if (!sandbox || !isBlank(settings.privateKey())) {
            requireConfigured();
            if (!EpointSignature.verify(settings.privateKey(), data, signature)) {
                throw ApiException.badRequest("Invalid callback signature");
            }
        }
        JsonNode body = parse(data);
        String orderId = text(body, "order_id");
        if (orderId == null) {
            throw ApiException.badRequest("Callback has no order_id");
        }
        PaymentStatus status =
                switch (String.valueOf(text(body, "status"))) {
                    case "success" -> PaymentStatus.SUCCEEDED;
                    case "error", "server_error", "failed" -> PaymentStatus.FAILED;
                    default -> PaymentStatus.PENDING;
                };
        BigDecimal amount = body.hasNonNull("amount") ? new BigDecimal(body.get("amount").asText()) : null;
        return new CallbackResult(orderId, text(body, "transaction"), status, amount);
    }

    @Override
    public RefundResult refund(RefundCommand command) {
        if (sandbox) {
            return new RefundResult("sandbox-refund-" + command.idempotencyKey(), RefundStatus.SUCCEEDED);
        }
        requireConfigured();
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("public_key", settings.publicKey());
        payload.put("language", "az");
        payload.put("transaction", command.providerReference());
        payload.put("amount", command.amount().toPlainString());
        payload.put("currency", command.currency());
        JsonNode answer = call("/api/1/reverse", payload);
        boolean ok = "success".equals(text(answer, "status"));
        return new RefundResult(text(answer, "transaction"), ok ? RefundStatus.SUCCEEDED : RefundStatus.FAILED);
    }

    private JsonNode call(String path, Map<String, Object> payload) {
        try {
            String data = EpointSignature.encode(json.writeValueAsString(payload));
            MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
            form.add("data", data);
            form.add("signature", EpointSignature.sign(settings.privateKey(), data));
            String body = http.post()
                    .uri(settings.baseUrl() + path)
                    .contentType(org.springframework.http.MediaType.APPLICATION_FORM_URLENCODED)
                    .body(form)
                    .retrieve()
                    .body(String.class);
            return json.readTree(body);
        } catch (RestClientException | JsonProcessingException e) {
            throw ApiException.unavailable("Payment provider is unreachable");
        }
    }

    private JsonNode parse(String data) {
        try {
            return json.readTree(EpointSignature.decode(data));
        } catch (JsonProcessingException | IllegalArgumentException e) {
            throw ApiException.badRequest("Malformed callback data");
        }
    }

    private void requireConfigured() {
        if (isBlank(settings.publicKey()) || isBlank(settings.privateKey())) {
            throw ApiException.unavailable("Payment provider is not configured");
        }
    }

    private static String text(JsonNode node, String field) {
        return node != null && node.hasNonNull(field) ? node.get(field).asText() : null;
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
