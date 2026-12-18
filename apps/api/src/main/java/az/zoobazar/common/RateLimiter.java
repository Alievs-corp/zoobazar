package az.zoobazar.common;

import java.time.Duration;
import org.springframework.stereotype.Component;

@Component
public class RateLimiter {

    private final CacheStore cache;

    public RateLimiter(CacheStore cache) {
        this.cache = cache;
    }

    public void check(String key, int limit, Duration window) {
        if (cache.increment("rate:" + key, window) > limit) {
            throw ApiException.tooMany("Too many requests, try again later");
        }
    }
}
