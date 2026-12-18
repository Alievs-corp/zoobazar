package az.zoobazar.security;

import az.zoobazar.common.CacheStore;
import java.time.Clock;
import java.time.Duration;
import org.springframework.stereotype.Component;

@Component
public class TokenBlacklist {

    private static final String PREFIX = "jwt:blacklist:";

    private final CacheStore cache;
    private final Clock clock;

    public TokenBlacklist(CacheStore cache, Clock clock) {
        this.cache = cache;
        this.clock = clock;
    }

    public void revoke(TokenClaims claims) {
        Duration remaining = Duration.between(clock.instant(), claims.expiresAt());
        if (remaining.isNegative() || remaining.isZero()) {
            return;
        }
        cache.set(PREFIX + claims.jti(), "1", remaining);
    }

    public boolean isRevoked(String jti) {
        return cache.exists(PREFIX + jti);
    }
}
