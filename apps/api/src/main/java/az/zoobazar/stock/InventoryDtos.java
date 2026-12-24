package az.zoobazar.stock;

import az.zoobazar.catalog.Product;
import az.zoobazar.catalog.ProductStatus;
import az.zoobazar.catalog.ProductVariant;
import az.zoobazar.common.Translations;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.UUID;

public final class InventoryDtos {

    public static final int MAX_QUANTITY = 100_000;

    private InventoryDtos() {
    }

    public record AdjustmentRequest(
            @NotNull @Min(-MAX_QUANTITY) @Max(MAX_QUANTITY) Integer delta,
            @NotNull StockReason reason,
            @Size(max = 500) String note) {
    }

    public record ThresholdRequest(@NotNull @Min(0) @Max(MAX_QUANTITY) Integer lowStockThreshold) {
    }

    public record InventorySummary(long total, long low, long out) {
    }

    public record InventoryItem(
            UUID variantId,
            UUID productId,
            String productName,
            String variantName,
            String sku,
            String vendorName,
            ProductStatus productStatus,
            boolean active,
            int stock,
            int lowStockThreshold,
            StockLevel level) {

        public static InventoryItem from(ProductVariant variant) {
            Product product = variant.getProduct();
            return new InventoryItem(
                    variant.getId(),
                    product.getId(),
                    Translations.forRequest(product.getNameTranslations(), product.getName()),
                    Translations.forRequest(variant.getNameTranslations(), variant.getName()),
                    variant.getSku(),
                    product.getVendor().getName(),
                    product.getStatus(),
                    variant.isActive(),
                    variant.getStock(),
                    variant.getLowStockThreshold(),
                    StockLevel.of(variant.getStock(), variant.getLowStockThreshold()));
        }
    }

    public record AdjustmentEntry(
            UUID id, int delta, int stockAfter, StockReason reason, String note, String actorName, Instant createdAt) {

        public static AdjustmentEntry from(StockAdjustment adjustment) {
            return new AdjustmentEntry(
                    adjustment.getId(),
                    adjustment.getDelta(),
                    adjustment.getStockAfter(),
                    adjustment.getReason(),
                    adjustment.getNote(),
                    adjustment.getActor() == null ? null : adjustment.getActor().getName(),
                    adjustment.getCreatedAt());
        }
    }

    public record StockChange(int stock, Integer delta, StockReason reason, String note) {
    }

    public record ThresholdChange(int lowStockThreshold) {
    }
}
