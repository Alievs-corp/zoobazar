package az.zoobazar.order;

import az.zoobazar.cart.CartService;
import az.zoobazar.catalog.Product;
import az.zoobazar.catalog.ProductVariant;
import az.zoobazar.common.Money;
import az.zoobazar.common.Translations;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public final class ReorderDtos {

    private ReorderDtos() {
    }

    public enum ReorderAvailability {
        AVAILABLE,
        OUT_OF_STOCK,
        UNAVAILABLE;

        static ReorderAvailability of(ProductVariant variant) {
            if (variant == null || !CartService.isPurchasable(variant)) {
                return UNAVAILABLE;
            }
            return variant.getStock() > 0 ? AVAILABLE : OUT_OF_STOCK;
        }
    }

    public record ReorderLine(
            UUID variantId,
            UUID productId,
            String slug,
            String name,
            String variantName,
            String imageUrl,
            int quantity,
            BigDecimal previousPrice,
            BigDecimal price,
            int stock,
            ReorderAvailability availability) {

        static ReorderLine from(OrderItem item, int quantity) {
            ProductVariant variant = item.getVariant();
            BigDecimal previousPrice = Money.of(item.getUnitPrice());
            if (variant == null) {
                return new ReorderLine(
                        null,
                        null,
                        null,
                        item.getProductName(),
                        item.getVariantName(),
                        null,
                        quantity,
                        previousPrice,
                        null,
                        0,
                        ReorderAvailability.UNAVAILABLE);
            }
            Product product = variant.getProduct();
            ReorderAvailability availability = ReorderAvailability.of(variant);
            boolean purchasable = availability != ReorderAvailability.UNAVAILABLE;
            return new ReorderLine(
                    variant.getId(),
                    product.getId(),
                    product.getSlug(),
                    Translations.forRequest(product.getNameTranslations(), product.getName()),
                    Translations.forRequest(variant.getNameTranslations(), variant.getName()),
                    product.getImages().isEmpty() ? null : product.getImages().get(0),
                    quantity,
                    previousPrice,
                    purchasable ? Money.of(variant.getPrice()) : null,
                    purchasable ? variant.getStock() : 0,
                    availability);
        }
    }

    public record ReorderProduct(ReorderLine item, Instant lastOrderedAt) {
    }
}
