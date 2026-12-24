package az.zoobazar.stock;

import az.zoobazar.audit.AuditService;
import az.zoobazar.catalog.CatalogService;
import az.zoobazar.catalog.ProductVariant;
import az.zoobazar.catalog.ProductVariantRepository;
import az.zoobazar.common.ApiException;
import az.zoobazar.common.PageResponse;
import az.zoobazar.security.AuthenticatedUser;
import az.zoobazar.security.Role;
import az.zoobazar.stock.InventoryDtos.AdjustmentEntry;
import az.zoobazar.stock.InventoryDtos.AdjustmentRequest;
import az.zoobazar.stock.InventoryDtos.InventoryItem;
import az.zoobazar.stock.InventoryDtos.InventorySummary;
import az.zoobazar.stock.InventoryDtos.StockChange;
import az.zoobazar.stock.InventoryDtos.ThresholdChange;
import az.zoobazar.vendor.Vendor;
import az.zoobazar.vendor.VendorRepository;
import java.util.Map;
import java.util.UUID;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class InventoryService {

    private static final Map<String, String> SORT_FIELDS = Map.of(
            "stock", "stock", "sku", "sku", "product", "product.name", "threshold", "lowStockThreshold");

    private final ProductVariantRepository variants;
    private final StockAdjustmentRepository adjustments;
    private final StockHistory history;
    private final VendorRepository vendors;
    private final AuditService audit;

    public InventoryService(
            ProductVariantRepository variants,
            StockAdjustmentRepository adjustments,
            StockHistory history,
            VendorRepository vendors,
            AuditService audit) {
        this.variants = variants;
        this.adjustments = adjustments;
        this.history = history;
        this.vendors = vendors;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public PageResponse<InventoryItem> list(
            AuthenticatedUser actor, String query, StockLevel level, String sort, int page, int size) {
        return PageResponse.of(
                variants.findAll(
                        InventorySpecifications.matching(vendorScope(actor), query, level),
                        PageRequest.of(Math.max(page, 0), CatalogService.clampSize(size), parseSort(sort))),
                InventoryItem::from);
    }

    @Transactional(readOnly = true)
    public InventorySummary summary(AuthenticatedUser actor) {
        UUID scope = vendorScope(actor);
        return new InventorySummary(count(scope, null), count(scope, StockLevel.LOW), count(scope, StockLevel.OUT));
    }

    @Transactional(readOnly = true)
    public PageResponse<AdjustmentEntry> history(AuthenticatedUser actor, UUID variantId, int page, int size) {
        ProductVariant variant = variants.findById(variantId).orElseThrow(InventoryService::notFound);
        requireOwned(actor, variant);
        return PageResponse.of(
                adjustments.findByVariantIdOrderByCreatedAtDescIdDesc(
                        variantId, PageRequest.of(Math.max(page, 0), CatalogService.clampSize(size))),
                AdjustmentEntry::from);
    }

    @Transactional
    public InventoryItem adjust(AuthenticatedUser actor, UUID variantId, AdjustmentRequest request) {
        int delta = request.delta();
        String note = request.note() == null || request.note().isBlank() ? null : request.note().trim();
        if (delta == 0) {
            throw ApiException.badRequest("The change must not be zero");
        }
        if (!request.reason().allows(delta)) {
            throw ApiException.badRequest("The reason does not fit the change");
        }
        if (request.reason() == StockReason.OTHER && note == null) {
            throw ApiException.badRequest("A note is required for this reason");
        }
        ProductVariant variant = findForUpdate(actor, variantId);
        int before = variant.getStock();
        long after = (long) before + delta;
        if (after < 0) {
            throw ApiException.conflict("Only " + before + " left in stock");
        }
        if (after > Integer.MAX_VALUE) {
            throw ApiException.badRequest("The stock would be too large");
        }
        variant.setStock((int) after);
        history.record(actor, variant, delta, request.reason(), note);
        audit.record(
                "STOCK_ADJUST",
                "ProductVariant",
                variantId,
                new StockChange(before, null, null, null),
                new StockChange(variant.getStock(), delta, request.reason(), note));
        return InventoryItem.from(variant);
    }

    @Transactional
    public InventoryItem setThreshold(AuthenticatedUser actor, UUID variantId, int threshold) {
        ProductVariant variant = findForUpdate(actor, variantId);
        ThresholdChange before = new ThresholdChange(variant.getLowStockThreshold());
        variant.setLowStockThreshold(threshold);
        audit.record("STOCK_THRESHOLD_UPDATE", "ProductVariant", variantId, before, new ThresholdChange(threshold));
        return InventoryItem.from(variant);
    }

    private long count(UUID vendorId, StockLevel level) {
        return variants.count(InventorySpecifications.matching(vendorId, null, level));
    }

    private ProductVariant findForUpdate(AuthenticatedUser actor, UUID variantId) {
        ProductVariant variant = variants.findByIdForUpdate(variantId).orElseThrow(InventoryService::notFound);
        requireOwned(actor, variant);
        return variant;
    }

    private void requireOwned(AuthenticatedUser actor, ProductVariant variant) {
        UUID scope = vendorScope(actor);
        if (scope != null && !scope.equals(variant.getProduct().getVendor().getId())) {
            throw notFound();
        }
    }

    private UUID vendorScope(AuthenticatedUser actor) {
        if (actor.role() != Role.VENDOR) {
            return null;
        }
        return vendors.findByOwnerId(actor.id())
                .map(Vendor::getId)
                .orElseThrow(() -> ApiException.forbidden("No vendor account"));
    }

    private static ApiException notFound() {
        return ApiException.notFound("Variant not found");
    }

    private static Sort parseSort(String value) {
        String[] parts = value == null ? new String[0] : value.split(",");
        String field = parts.length == 0 ? "stock" : SORT_FIELDS.getOrDefault(parts[0], "stock");
        boolean descending = parts.length > 1 && parts[1].equalsIgnoreCase("desc");
        return Sort.by(descending ? Sort.Direction.DESC : Sort.Direction.ASC, field).and(Sort.by("sku"));
    }
}
