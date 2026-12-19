package az.zoobazar.catalog.admin;

import az.zoobazar.catalog.PetType;
import az.zoobazar.catalog.admin.AdminProductRequests.LocalizedInput;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.UUID;

public record AdminCategoryRequest(
        @NotNull @Valid CategoryName name,
        @Size(max = 180) String slug,
        UUID parentId,
        @Size(max = 500) String imageUrl,
        @Min(0) Integer sortOrder,
        PetType petType,
        Boolean active) {

    public record CategoryName(
            @NotBlank @Size(max = 160) String az,
            @Size(max = 160) String en,
            @Size(max = 160) String ru) implements LocalizedInput {
    }
}
