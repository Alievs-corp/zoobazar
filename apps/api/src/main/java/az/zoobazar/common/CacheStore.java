package az.zoobazar.common;

import java.time.Duration;
import java.util.Optional;

public interface CacheStore {

    Optional<String> get(String key);

    void set(String key, String value, Duration ttl);

    long increment(String key, Duration ttlWhenCreated);

    void delete(String key);

    boolean exists(String key);
}
