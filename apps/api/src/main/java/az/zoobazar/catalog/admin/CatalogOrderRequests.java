package az.zoobazar.catalog.admin;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;

public final class CatalogOrderRequests {

    private CatalogOrderRequests() {
    }

    public record CategoryPosition(@NotNull UUID id, UUID parentId, @NotNull @Min(0) Integer sortOrder) {
    }

    public record CategoryOrderRequest(@NotEmpty @Size(max = 1000) List<@Valid @NotNull CategoryPosition> items) {
    }

    public record BrandOrderRequest(@NotEmpty @Size(max = 1000) List<@NotNull UUID> ids) {
    }
}
