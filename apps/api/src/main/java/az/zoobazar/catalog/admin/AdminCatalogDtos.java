package az.zoobazar.catalog.admin;

import az.zoobazar.catalog.Brand;
import az.zoobazar.catalog.Category;
import az.zoobazar.catalog.PetType;
import az.zoobazar.common.Translations;
import java.util.Map;
import java.util.UUID;

public final class AdminCatalogDtos {

    private AdminCatalogDtos() {
    }

    public record AdminCategory(
            UUID id,
            UUID parentId,
            String name,
            Map<String, String> nameTranslations,
            String slug,
            String imageUrl,
            PetType petType,
            int sortOrder,
            boolean active,
            long productCount) {

        public static AdminCategory from(Category c, long productCount) {
            return new AdminCategory(
                    c.getId(),
                    c.getParent() == null ? null : c.getParent().getId(),
                    Translations.forRequest(c.getNameTranslations(), c.getName()),
                    Translations.withFallback(c.getNameTranslations(), c.getName()),
                    c.getSlug(),
                    c.getImageUrl(),
                    c.getPetType(),
                    c.getSortOrder(),
                    c.isActive(),
                    productCount);
        }
    }

    public record AdminBrand(
            UUID id,
            String name,
            String slug,
            String logoUrl,
            int sortOrder,
            long productCount) {

        public static AdminBrand from(Brand b, long productCount) {
            return new AdminBrand(b.getId(), b.getName(), b.getSlug(), b.getLogoUrl(), b.getSortOrder(), productCount);
        }
    }
}
