package az.zoobazar.support;

import az.zoobazar.common.CacheStore;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

public class InMemoryCacheStore implements CacheStore {

    private record Entry(String value, Instant expiresAt) {
    }

    private final Map<String, Entry> entries = new HashMap<>();
    private final Clock clock;

    public InMemoryCacheStore(Clock clock) {
        this.clock = clock;
    }

    private Optional<Entry> live(String key) {
        Entry entry = entries.get(key);
        if (entry == null) {
            return Optional.empty();
        }
        if (!entry.expiresAt().isAfter(clock.instant())) {
            entries.remove(key);
            return Optional.empty();
        }
        return Optional.of(entry);
    }

    @Override
    public Optional<String> get(String key) {
        return live(key).map(Entry::value);
    }

    @Override
    public void set(String key, String value, Duration ttl) {
        entries.put(key, new Entry(value, clock.instant().plus(ttl)));
    }

    @Override
    public long increment(String key, Duration ttlWhenCreated) {
        Optional<Entry> current = live(key);
        if (current.isEmpty()) {
            entries.put(key, new Entry("1", clock.instant().plus(ttlWhenCreated)));
            return 1;
        }
        long next = Long.parseLong(current.get().value()) + 1;
        entries.put(key, new Entry(String.valueOf(next), current.get().expiresAt()));
        return next;
    }

    @Override
    public void delete(String key) {
        entries.remove(key);
    }

    @Override
    public boolean exists(String key) {
        return live(key).isPresent();
    }
}
