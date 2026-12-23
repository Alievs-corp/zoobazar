package az.zoobazar.catalog;

import az.zoobazar.common.Money;
import az.zoobazar.common.Translations;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public final class CatalogDtos {

    private CatalogDtos() {
    }

    public record CategoryResponse(
            UUID id,
            UUID parentId,
            String name,
            String slug,
            String imageUrl,
            PetType petType,
            int sortOrder,
            boolean active,
            List<CategoryResponse> children) {

        public static CategoryResponse flat(Category c) {
            return new CategoryResponse(
                    c.getId(),
                    c.getParent() == null ? null : c.getParent().getId(),
                    Translations.forRequest(c.getNameTranslations(), c.getName()),
                    c.getSlug(),
                    c.getImageUrl(),
                    c.getPetType(),
                    c.getSortOrder(),
                    c.isActive(),
                    List.of());
        }
    }

    public record NamedRef(UUID id, String name, String slug) {

        public static NamedRef of(Category c) {
            return new NamedRef(c.getId(), Translations.forRequest(c.getNameTranslations(), c.getName()), c.getSlug());
        }
    }

    private record DefaultOffer(UUID variantId, String variantName, BigDecimal price, BigDecimal compareAtPrice) {

        private static DefaultOffer of(Product p) {
            return p.defaultVariant()
                    .map(v -> new DefaultOffer(
                            v.getId(),
                            Translations.forRequest(v.getNameTranslations(), v.getName()),
                            Money.of(v.getPrice()),
                            v.getCompareAtPrice() == null ? null : Money.of(v.getCompareAtPrice())))
                    .orElseGet(() -> new DefaultOffer(null, null, Money.of(p.getMinPrice()), null));
        }
    }

    public record ProductSummary(
            UUID id,
            String slug,
            String name,
            NamedRef brand,
            NamedRef category,
            PetType petType,
            String imageUrl,
            BigDecimal minPrice,
            double rating,
            int ratingCount,
            ProductStatus status,
            UUID categoryId,
            UUID defaultVariantId,
            String defaultVariantName,
            BigDecimal price,
            BigDecimal compareAtPrice) {

        public static ProductSummary from(Product p) {
            DefaultOffer offer = DefaultOffer.of(p);
            return new ProductSummary(
                    p.getId(),
                    p.getSlug(),
                    Translations.forRequest(p.getNameTranslations(), p.getName()),
                    p.getBrand() == null
                            ? null
                            : new NamedRef(p.getBrand().getId(), p.getBrand().getName(), p.getBrand().getSlug()),
                    NamedRef.of(p.getCategory()),
                    p.getPetType(),
                    p.getImages().isEmpty() ? null : p.getImages().get(0),
                    Money.of(p.getMinPrice()),
                    p.getRating().doubleValue(),
                    p.getRatingCount(),
                    p.getStatus(),
                    p.getCategory().getId(),
                    offer.variantId(),
                    offer.variantName(),
                    offer.price(),
                    offer.compareAtPrice());
        }
    }

    public record VariantResponse(
            UUID id,
            String sku,
            String name,
            Map<String, String> nameTranslations,
            BigDecimal price,
            BigDecimal compareAtPrice,
            int stock,
            BigDecimal weight,
            String barcode,
            boolean active) {

        public static VariantResponse from(ProductVariant v) {
            return new VariantResponse(
                    v.getId(),
                    v.getSku(),
                    Translations.forRequest(v.getNameTranslations(), v.getName()),
                    Translations.withFallback(v.getNameTranslations(), v.getName()),
                    Money.of(v.getPrice()),
                    v.getCompareAtPrice() == null ? null : Money.of(v.getCompareAtPrice()),
                    v.getStock(),
                    v.getWeight(),
                    v.getBarcode(),
                    v.isActive());
        }
    }

    public record ProductDetail(
            UUID id,
            String slug,
            String name,
            Map<String, String> nameTranslations,
            String description,
            Map<String, String> descriptionTranslations,
            ProductStatus status,
            PetType petType,
            List<String> images,
            Map<String, String> attributes,
            NamedRef brand,
            NamedRef category,
            NamedRef vendor,
            double rating,
            int ratingCount,
            BigDecimal minPrice,
            List<VariantResponse> variants,
            String imageUrl,
            UUID categoryId,
            UUID defaultVariantId,
            String defaultVariantName,
            BigDecimal price,
            BigDecimal compareAtPrice) {

        public static ProductDetail from(Product p, boolean onlyActiveVariants) {
            DefaultOffer offer = DefaultOffer.of(p);
            return new ProductDetail(
                    p.getId(),
                    p.getSlug(),
                    Translations.forRequest(p.getNameTranslations(), p.getName()),
                    Translations.withFallback(p.getNameTranslations(), p.getName()),
                    Translations.forRequest(p.getDescriptionTranslations(), p.getDescription()),
                    Translations.withFallback(p.getDescriptionTranslations(), p.getDescription()),
                    p.getStatus(),
                    p.getPetType(),
                    List.copyOf(p.getImages()),
                    Map.copyOf(p.getAttributes()),
                    p.getBrand() == null
                            ? null
                            : new NamedRef(p.getBrand().getId(), p.getBrand().getName(), p.getBrand().getSlug()),
                    NamedRef.of(p.getCategory()),
                    new NamedRef(p.getVendor().getId(), p.getVendor().getName(), p.getVendor().getSlug()),
                    p.getRating().doubleValue(),
                    p.getRatingCount(),
                    Money.of(p.getMinPrice()),
                    p.getVariants().stream()
                            .filter(v -> !onlyActiveVariants || v.isActive())
                            .map(VariantResponse::from)
                            .toList(),
                    p.getImages().isEmpty() ? null : p.getImages().get(0),
                    p.getCategory().getId(),
                    offer.variantId(),
                    offer.variantName(),
                    offer.price(),
                    offer.compareAtPrice());
        }
    }
}
