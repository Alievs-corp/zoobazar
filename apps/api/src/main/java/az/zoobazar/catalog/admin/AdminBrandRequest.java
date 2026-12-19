package az.zoobazar.catalog.admin;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AdminBrandRequest(
        @NotBlank @Size(max = 160) String name,
        @Size(max = 180) String slug,
        @Size(max = 500) String logoUrl,
        @Min(0) Integer sortOrder) {
}
