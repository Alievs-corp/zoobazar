package az.zoobazar.content;

import az.zoobazar.common.ApiException;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ContentService {

    private static final List<ContentType> HOME_TYPES = List.of(ContentType.HERO, ContentType.SHELF, ContentType.MARQUEE, ContentType.FOOTER);

    private final ContentBlockRepository blocks;
    private final ObjectMapper mapper;
    private final Clock clock;

    public ContentService(ContentBlockRepository blocks, ObjectMapper mapper, Clock clock) {
        this.blocks = blocks;
        this.mapper = mapper;
        this.clock = clock;
    }

    public record BlockResponse(UUID id, String key, ContentType type, JsonNode payload, int sortOrder) {
    }

    @Transactional(readOnly = true)
    public List<BlockResponse> home() {
        Instant now = clock.instant();
        return blocks.findByActiveTrueAndTypeInOrderBySortOrderAscCreatedAtAsc(HOME_TYPES).stream()
                .filter(b -> visible(b, now))
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public BlockResponse announcement() {
        Instant now = clock.instant();
        return blocks.findByActiveTrueAndTypeInOrderBySortOrderAscCreatedAtAsc(List.of(ContentType.ANNOUNCEMENT)).stream()
                .filter(b -> visible(b, now))
                .findFirst()
                .map(this::toResponse)
                .orElse(null);
    }

    @Transactional(readOnly = true)
    public BlockResponse page(String slug) {
        return blocks.findByKeyAndTypeAndActiveTrue(slug, ContentType.PAGE)
                .map(this::toResponse)
                .orElseThrow(() -> ApiException.notFound("Page not found"));
    }

    static boolean visible(ContentBlock block, Instant now) {
        return (block.getStartsAt() == null || !block.getStartsAt().isAfter(now))
                && (block.getEndsAt() == null || block.getEndsAt().isAfter(now));
    }

    private BlockResponse toResponse(ContentBlock block) {
        try {
            return new BlockResponse(
                    block.getId(), block.getKey(), block.getType(), mapper.readTree(block.getPayload()), block.getSortOrder());
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Invalid content payload for " + block.getKey(), e);
        }
    }
}
