package az.zoobazar.content.admin;

import az.zoobazar.common.ApiResponse;
import az.zoobazar.content.ContentType;
import az.zoobazar.content.admin.AdminContentDtos.BlockRequest;
import az.zoobazar.content.admin.AdminContentDtos.BlockResponse;
import az.zoobazar.content.admin.AdminContentDtos.ReorderRequest;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/admin/content/blocks")
@PreAuthorize("hasAnyRole('STAFF','ADMIN')")
public class AdminContentController {

    private final AdminContentService service;

    public AdminContentController(AdminContentService service) {
        this.service = service;
    }

    @GetMapping
    public ApiResponse<List<BlockResponse>> list(@RequestParam(required = false) ContentType type) {
        return ApiResponse.ok(service.list(type));
    }

    @GetMapping("/{id}")
    public ApiResponse<BlockResponse> get(@PathVariable UUID id) {
        return ApiResponse.ok(service.get(id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<BlockResponse> create(@Valid @RequestBody BlockRequest request) {
        return ApiResponse.ok(service.create(request));
    }

    @PutMapping("/{id}")
    public ApiResponse<BlockResponse> update(@PathVariable UUID id, @Valid @RequestBody BlockRequest request) {
        return ApiResponse.ok(service.update(id, request));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@PathVariable UUID id) {
        service.delete(id);
        return ApiResponse.ok("Deleted", null);
    }

    @PutMapping("/order")
    public ApiResponse<List<BlockResponse>> reorder(@Valid @RequestBody ReorderRequest request) {
        return ApiResponse.ok(service.reorder(request));
    }
}
