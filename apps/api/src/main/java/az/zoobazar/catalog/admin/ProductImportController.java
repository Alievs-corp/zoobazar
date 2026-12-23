package az.zoobazar.catalog.admin;

import az.zoobazar.catalog.admin.ProductImportDtos.ImportReport;
import az.zoobazar.common.ApiException;
import az.zoobazar.common.ApiResponse;
import az.zoobazar.security.CurrentUser;
import java.io.IOException;
import java.util.UUID;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/admin/products/import")
@PreAuthorize("hasAnyRole('VENDOR','STAFF','ADMIN')")
public class ProductImportController {

    private final ProductImportService service;

    public ProductImportController(ProductImportService service) {
        this.service = service;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<ImportReport> importProducts(
            @RequestParam("file") MultipartFile file,
            @RequestParam(defaultValue = "false") boolean dryRun,
            @RequestParam(required = false) UUID vendorId) {
        ImportReport report = service.importCsv(CurrentUser.require(), read(file), dryRun, vendorId);
        return ApiResponse.ok(message(report), report);
    }

    private static byte[] read(MultipartFile file) {
        try {
            return file.getBytes();
        } catch (IOException e) {
            throw ApiException.badRequest("The file could not be read");
        }
    }

    private static String message(ImportReport report) {
        if (!report.errors().isEmpty()) {
            return "The file has errors; nothing was imported";
        }
        return report.imported() ? "Imported" : "Ready to import";
    }
}
