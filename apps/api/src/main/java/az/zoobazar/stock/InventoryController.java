package az.zoobazar.stock;

import az.zoobazar.common.ApiResponse;
import az.zoobazar.common.PageResponse;
import az.zoobazar.security.CurrentUser;
import az.zoobazar.stock.InventoryDtos.AdjustmentEntry;
import az.zoobazar.stock.InventoryDtos.AdjustmentRequest;
import az.zoobazar.stock.InventoryDtos.InventoryItem;
import az.zoobazar.stock.InventoryDtos.InventorySummary;
import az.zoobazar.stock.InventoryDtos.ThresholdRequest;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/admin/inventory")
@PreAuthorize("hasAnyRole('VENDOR','STAFF','ADMIN')")
public class InventoryController {

    private final InventoryService service;

    public InventoryController(InventoryService service) {
        this.service = service;
    }

    @GetMapping
    public ApiResponse<PageResponse<InventoryItem>> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) StockLevel level,
            @RequestParam(required = false) String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.ok(service.list(CurrentUser.require(), q, level, sort, page, size));
    }

    @GetMapping("/summary")
    public ApiResponse<InventorySummary> summary() {
        return ApiResponse.ok(service.summary(CurrentUser.require()));
    }

    @GetMapping("/{variantId}/adjustments")
    public ApiResponse<PageResponse<AdjustmentEntry>> history(
            @PathVariable UUID variantId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.ok(service.history(CurrentUser.require(), variantId, page, size));
    }

    @PostMapping("/{variantId}/adjustments")
    public ApiResponse<InventoryItem> adjust(
            @PathVariable UUID variantId, @Valid @RequestBody AdjustmentRequest request) {
        return ApiResponse.ok(service.adjust(CurrentUser.require(), variantId, request));
    }

    @PutMapping("/{variantId}/threshold")
    public ApiResponse<InventoryItem> setThreshold(
            @PathVariable UUID variantId, @Valid @RequestBody ThresholdRequest request) {
        return ApiResponse.ok(service.setThreshold(CurrentUser.require(), variantId, request.lowStockThreshold()));
    }
}
