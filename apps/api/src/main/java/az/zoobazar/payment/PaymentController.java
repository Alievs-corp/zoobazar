package az.zoobazar.payment;

import az.zoobazar.common.ApiException;
import az.zoobazar.common.ApiResponse;
import az.zoobazar.common.RateLimiter;
import az.zoobazar.payment.PaymentDtos.CheckoutRequest;
import az.zoobazar.payment.PaymentDtos.CheckoutResponse;
import az.zoobazar.payment.PaymentProvider.CallbackResult;
import az.zoobazar.security.CurrentUser;
import jakarta.validation.Valid;
import java.time.Duration;
import java.util.UUID;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/payments")
public class PaymentController {

    private static final int MIN_KEY = 8;
    private static final int MAX_KEY = 64;

    private final CheckoutService checkout;
    private final PaymentConfirmationService confirmation;
    private final PaymentProviders providers;
    private final RateLimiter rateLimiter;

    public PaymentController(
            CheckoutService checkout,
            PaymentConfirmationService confirmation,
            PaymentProviders providers,
            RateLimiter rateLimiter) {
        this.checkout = checkout;
        this.confirmation = confirmation;
        this.providers = providers;
        this.rateLimiter = rateLimiter;
    }

    @PostMapping("/checkout")
    public ApiResponse<CheckoutResponse> checkout(
            @RequestHeader("Idempotency-Key") String idempotencyKey, @Valid @RequestBody CheckoutRequest request) {
        if (idempotencyKey.length() < MIN_KEY || idempotencyKey.length() > MAX_KEY) {
            throw ApiException.badRequest("Idempotency-Key must be 8 to 64 characters");
        }
        UUID userId = CurrentUser.id();
        rateLimiter.check("checkout:" + userId, 10, Duration.ofMinutes(1));
        return ApiResponse.ok(checkout.checkout(userId, idempotencyKey, request));
    }

    @PostMapping("/callback/epoint")
    public ApiResponse<Void> epointCallback(@RequestParam String data, @RequestParam String signature) {
        CallbackResult result = providers.forMethod(PaymentMethod.CARD).verifyCallback(data, signature);
        confirmation.confirm(result);
        return ApiResponse.ok("Processed", null);
    }
}
