package az.zoobazar.catalog;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.UUID;

public record ProductFilter(
        String query,
        Collection<UUID> categoryIds,
        PetType petType,
        UUID brandId,
        UUID vendorId,
        BigDecimal minPrice,
        BigDecimal maxPrice,
        Boolean inStock,
        ProductStatus status) {
}
