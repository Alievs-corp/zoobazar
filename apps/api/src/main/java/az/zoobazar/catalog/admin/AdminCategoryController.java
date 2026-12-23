package az.zoobazar.catalog.admin;

import az.zoobazar.catalog.admin.AdminCatalogDtos.AdminCategory;
import az.zoobazar.catalog.admin.CatalogOrderRequests.CategoryOrderRequest;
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
@RequestMapping("/admin/categories")
@PreAuthorize("hasAnyRole('VENDOR','STAFF','ADMIN')")
public class AdminCategoryController {

    private final AdminCategoryService service;

    public AdminCategoryController(AdminCategoryService service) {
        this.service = service;
    }

    @GetMapping
    public ApiResponse<List<AdminCategory>> list() {
        return ApiResponse.ok(service.list());
    }

    @GetMapping("/{id}")
    public ApiResponse<AdminCategory> get(@PathVariable UUID id) {
        return ApiResponse.ok(service.get(id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('STAFF','ADMIN')")
    public ApiResponse<AdminCategory> create(@Valid @RequestBody AdminCategoryRequest request) {
        return ApiResponse.ok(service.create(request));
    }

    @PutMapping("/order")
    @PreAuthorize("hasAnyRole('STAFF','ADMIN')")
    public ApiResponse<List<AdminCategory>> reorder(@Valid @RequestBody CategoryOrderRequest request) {
        return ApiResponse.ok(service.reorder(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('STAFF','ADMIN')")
    public ApiResponse<AdminCategory> update(@PathVariable UUID id, @Valid @RequestBody AdminCategoryRequest request) {
        return ApiResponse.ok(service.update(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('STAFF','ADMIN')")
    public ApiResponse<Void> delete(@PathVariable UUID id) {
        service.delete(id);
        return ApiResponse.ok("Deleted", null);
    }
}
