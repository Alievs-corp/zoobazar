package az.zoobazar.catalog.admin;

import az.zoobazar.catalog.admin.AdminCatalogDtos.AdminBrand;
import az.zoobazar.catalog.admin.CatalogOrderRequests.BrandOrderRequest;
import az.zoobazar.common.ApiResponse;
import jakarta.validation.Valid;
import java.util.List;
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
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/admin/brands")
@PreAuthorize("hasAnyRole('VENDOR','STAFF','ADMIN')")
public class AdminBrandController {

    private final AdminBrandService service;

    public AdminBrandController(AdminBrandService service) {
        this.service = service;
    }

    @GetMapping
    public ApiResponse<List<AdminBrand>> list() {
        return ApiResponse.ok(service.list());
    }

    @GetMapping("/{id}")
    public ApiResponse<AdminBrand> get(@PathVariable UUID id) {
        return ApiResponse.ok(service.get(id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('STAFF','ADMIN')")
    public ApiResponse<AdminBrand> create(@Valid @RequestBody AdminBrandRequest request) {
        return ApiResponse.ok(service.create(request));
    }

    @PutMapping("/order")
    @PreAuthorize("hasAnyRole('STAFF','ADMIN')")
    public ApiResponse<List<AdminBrand>> reorder(@Valid @RequestBody BrandOrderRequest request) {
        return ApiResponse.ok(service.reorder(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('STAFF','ADMIN')")
    public ApiResponse<AdminBrand> update(@PathVariable UUID id, @Valid @RequestBody AdminBrandRequest request) {
        return ApiResponse.ok(service.update(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('STAFF','ADMIN')")
    public ApiResponse<Void> delete(@PathVariable UUID id) {
        service.delete(id);
        return ApiResponse.ok("Deleted", null);
    }
}
