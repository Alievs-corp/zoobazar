package az.zoobazar.content.admin;

import az.zoobazar.content.ContentType;
import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class AdminContentDtos {

    private AdminContentDtos() {
    }

    public record BlockRequest(
            @Size(max = 120) String key,
            @NotNull ContentType type,
            @NotNull JsonNode payload,
            @Min(0) Integer sortOrder,
            Boolean active,
            Instant startsAt,
            Instant endsAt) {
    }

    public record ReorderRequest(@NotNull ContentType type, @NotEmpty List<@NotNull UUID> ids) {
    }

    public record BlockResponse(
            UUID id,
            String key,
            ContentType type,
            JsonNode payload,
            int sortOrder,
            boolean active,
            Instant startsAt,
            Instant endsAt,
            Instant createdAt,
            Instant updatedAt) {
    }
}
