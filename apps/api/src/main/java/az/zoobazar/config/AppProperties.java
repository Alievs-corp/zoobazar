package az.zoobazar.config;

import java.time.Duration;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

@ConfigurationProperties(prefix = "app")
public record AppProperties(
        @DefaultValue Jwt jwt,
        @DefaultValue Otp otp,
        @DefaultValue Cors cors,
        @DefaultValue Payment payment,
        @DefaultValue Admin admin) {

    public record Jwt(
            String secret,
            @DefaultValue("1h") Duration accessTtl,
            @DefaultValue("30d") Duration refreshTtl) {
    }

    public record Otp(
            @DefaultValue("5m") Duration ttl,
            @DefaultValue("5") int maxAttempts,
            @DefaultValue("3") int maxRequests,
            @DefaultValue("10m") Duration requestWindow,
            @DefaultValue("6") int length) {
    }

    public record Cors(@DefaultValue("http://localhost:5173") List<String> allowedOrigins) {
    }

    public record Payment(@DefaultValue("15m") Duration unpaidTtl, @DefaultValue Epoint epoint) {
    }

    public record Epoint(
            boolean sandbox,
            String publicKey,
            String privateKey,
            @DefaultValue("https://epoint.az") String baseUrl,
            String resultUrl,
            String successUrl,
            String errorUrl) {
    }

    public record Admin(String phone, String name) {
    }
}
