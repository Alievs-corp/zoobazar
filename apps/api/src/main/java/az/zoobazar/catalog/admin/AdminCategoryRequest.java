package az.zoobazar.catalog.admin;

import az.zoobazar.catalog.PetType;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.UUID;

public record AdminCategoryRequest(
        @NotBlank @Size(max = 160) String name,
        @Size(max = 180) String slug,
        UUID parentId,
        @Size(max = 500) String imageUrl,
        @Min(0) Integer sortOrder,
        PetType petType,
        Boolean active) {
}
