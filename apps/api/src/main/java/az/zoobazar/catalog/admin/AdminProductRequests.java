package az.zoobazar.catalog.admin;

import az.zoobazar.catalog.PetType;
import az.zoobazar.catalog.ProductStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public final class AdminProductRequests {

    private AdminProductRequests() {
    }

    public record VariantRequest(
            @NotBlank @Size(max = 80) String sku,
            @Size(max = 160) String name,
            @NotNull @DecimalMin("0.01") BigDecimal price,
            @DecimalMin("0.01") BigDecimal compareAtPrice,
            @NotNull @Min(0) Integer stock,
            @DecimalMin("0.000") BigDecimal weight,
            @Size(max = 64) String barcode,
            Boolean active) {
    }

    public record ProductRequest(
            @NotBlank @Size(max = 255) String name,
            @Size(max = 280) String slug,
            @NotNull UUID categoryId,
            UUID brandId,
            UUID vendorId,
            @Size(max = 4000) String description,
            PetType petType,
            ProductStatus status,
            List<@NotBlank String> images,
            Map<String, String> attributes,
            @Valid List<VariantRequest> variants) {
    }
}
