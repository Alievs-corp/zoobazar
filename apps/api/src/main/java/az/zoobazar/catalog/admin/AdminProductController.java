package az.zoobazar.catalog.admin;

import az.zoobazar.catalog.CatalogDtos.ProductDetail;
import az.zoobazar.catalog.CatalogDtos.ProductSummary;
import az.zoobazar.catalog.CatalogDtos.VariantResponse;
import az.zoobazar.catalog.ProductStatus;
import az.zoobazar.catalog.admin.AdminProductRequests.ProductRequest;
import az.zoobazar.catalog.admin.AdminProductRequests.VariantRequest;
import az.zoobazar.common.ApiResponse;
import az.zoobazar.common.PageResponse;
import az.zoobazar.security.CurrentUser;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/admin/products")
@PreAuthorize("hasAnyRole('VENDOR','STAFF','ADMIN')")
public class AdminProductController {

    private final AdminProductService service;

    public AdminProductController(AdminProductService service) {
        this.service = service;
    }

    @GetMapping
    public ApiResponse<PageResponse<ProductSummary>> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) ProductStatus status,
            @RequestParam(required = false) String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.ok(service.list(CurrentUser.require(), q, status, sort, page, size));
    }

    @GetMapping("/{id}")
    public ApiResponse<ProductDetail> get(@PathVariable UUID id) {
        return ApiResponse.ok(service.get(CurrentUser.require(), id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<ProductDetail> create(@Valid @RequestBody ProductRequest request) {
        return ApiResponse.ok(service.create(CurrentUser.require(), request));
    }

    @PutMapping("/{id}")
    public ApiResponse<ProductDetail> update(@PathVariable UUID id, @Valid @RequestBody ProductRequest request) {
        return ApiResponse.ok(service.update(CurrentUser.require(), id, request));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> archive(@PathVariable UUID id) {
        service.archive(CurrentUser.require(), id);
        return ApiResponse.ok("Archived", null);
    }

    @PostMapping("/{id}/variants")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<VariantResponse> addVariant(@PathVariable UUID id, @Valid @RequestBody VariantRequest request) {
        return ApiResponse.ok(service.addVariant(CurrentUser.require(), id, request));
    }

    @PutMapping("/{id}/variants/{variantId}")
    public ApiResponse<VariantResponse> updateVariant(
            @PathVariable UUID id, @PathVariable UUID variantId, @Valid @RequestBody VariantRequest request) {
        return ApiResponse.ok(service.updateVariant(CurrentUser.require(), id, variantId, request));
    }

    @DeleteMapping("/{id}/variants/{variantId}")
    public ApiResponse<Void> deleteVariant(@PathVariable UUID id, @PathVariable UUID variantId) {
        service.deleteVariant(CurrentUser.require(), id, variantId);
        return ApiResponse.ok("Deleted", null);
    }
}
