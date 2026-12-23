package az.zoobazar.auth;

import az.zoobazar.common.ApiException;
import az.zoobazar.common.CacheStore;
import az.zoobazar.config.AppProperties;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.HexFormat;
import java.util.Optional;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.stereotype.Service;

@Service
public class OtpService {

    private static final String CODE_PREFIX = "otp:code:";
    private static final String ATTEMPTS_PREFIX = "otp:attempts:";
    private static final String REQUESTS_PREFIX = "otp:requests:";

    private final CacheStore cache;
    private final OtpSender sender;
    private final AppProperties.Otp properties;
    private final byte[] pepper;
    private final SecureRandom random = new SecureRandom();

    public OtpService(CacheStore cache, OtpSender sender, AppProperties appProperties) {
        this.cache = cache;
        this.sender = sender;
        this.properties = appProperties.otp();
        this.pepper = appProperties.jwt().secret().getBytes(StandardCharsets.UTF_8);
    }

    public void request(String phone) {
        long requests = cache.increment(REQUESTS_PREFIX + phone, properties.requestWindow());
        if (requests > properties.maxRequests()) {
            throw ApiException.tooMany("Too many code requests, try again later");
        }
        String code = generateCode();
        cache.set(CODE_PREFIX + phone, hash(phone, code), properties.ttl());
        cache.delete(ATTEMPTS_PREFIX + phone);
        sender.send(phone, code);
    }

    public void verify(String phone, String code) {
        Optional<String> stored = cache.get(CODE_PREFIX + phone);
        if (stored.isEmpty()) {
            throw ApiException.badRequest("Code expired or not requested");
        }
        long attempts = cache.increment(ATTEMPTS_PREFIX + phone, properties.ttl());
        if (attempts > properties.maxAttempts()) {
            cache.delete(CODE_PREFIX + phone);
            cache.delete(ATTEMPTS_PREFIX + phone);
            throw ApiException.tooMany("Too many attempts, request a new code");
        }
        boolean matches = MessageDigest.isEqual(
                stored.get().getBytes(StandardCharsets.UTF_8), hash(phone, code).getBytes(StandardCharsets.UTF_8));
        if (!matches) {
            throw ApiException.badRequest("Invalid code");
        }
        cache.delete(CODE_PREFIX + phone);
        cache.delete(ATTEMPTS_PREFIX + phone);
    }

    private String generateCode() {
        int bound = (int) Math.pow(10, properties.length());
        return String.format("%0" + properties.length() + "d", random.nextInt(bound));
    }

    private String hash(String phone, String code) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(pepper, "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal((phone + ":" + code).getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }
}
