package az.zoobazar.catalog.admin;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.zoobazar.catalog.admin.ProductImportDtos.ImportError;
import az.zoobazar.catalog.admin.ProductImportDtos.ImportReport;
import az.zoobazar.common.GlobalExceptionHandler;
import az.zoobazar.config.AppConfig;
import az.zoobazar.security.JwtAuthenticationFilter;
import az.zoobazar.security.JwtService;
import az.zoobazar.security.Role;
import az.zoobazar.security.SecurityConfig;
import az.zoobazar.security.TokenBlacklist;
import az.zoobazar.support.TestProps;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(controllers = ProductImportController.class)
@Import({SecurityConfig.class, JwtAuthenticationFilter.class, JwtService.class, AppConfig.class, GlobalExceptionHandler.class})
@TestPropertySource(properties = "app.jwt.secret=" + TestProps.SECRET)
class ProductImportControllerTest {

    private final MockMultipartFile file =
            new MockMultipartFile("file", "products.csv", "text/csv", "slug\n".getBytes(StandardCharsets.UTF_8));

    @Autowired
    private MockMvc mvc;

    @Autowired
    private JwtService jwt;

    @MockBean
    private ProductImportService service;

    @MockBean
    private TokenBlacklist blacklist;

    private String bearer(Role role) {
        return "Bearer " + jwt.issueAccess(UUID.randomUUID(), role).token();
    }

    @Test
    void shoppersCannotImport() throws Exception {
        mvc.perform(multipart("/admin/products/import").file(file)).andExpect(status().isUnauthorized());
        mvc.perform(multipart("/admin/products/import").file(file).header("Authorization", bearer(Role.USER)))
                .andExpect(status().isForbidden());
        verify(service, never()).importCsv(any(), any(), eq(false), any());
    }

    @Test
    void returnsTheReportWithRowErrors() throws Exception {
        UUID vendorId = UUID.randomUUID();
        ImportReport report = new ImportReport(true, false, 1, 0, 0, List.of(new ImportError(2, "price", "INVALID", "price must be a number like 12.50")));
        when(service.importCsv(any(), any(), eq(true), eq(vendorId))).thenReturn(report);

        mvc.perform(multipart("/admin/products/import")
                        .file(file)
                        .param("dryRun", "true")
                        .param("vendorId", vendorId.toString())
                        .header("Authorization", bearer(Role.ADMIN)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("The file has errors; nothing was imported"))
                .andExpect(jsonPath("$.data.errors[0].row").value(2))
                .andExpect(jsonPath("$.data.errors[0].column").value("price"))
                .andExpect(jsonPath("$.data.errors[0].code").value("INVALID"));
    }

    @Test
    void vendorsImportWithoutNamingAVendor() throws Exception {
        when(service.importCsv(any(), any(), eq(false), isNull())).thenReturn(new ImportReport(false, true, 1, 1, 1, List.of()));

        mvc.perform(multipart("/admin/products/import").file(file).header("Authorization", bearer(Role.VENDOR)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Imported"))
                .andExpect(jsonPath("$.data.products").value(1));
    }

    @Test
    void aRequestWithoutAFileIsMalformed() throws Exception {
        mvc.perform(multipart("/admin/products/import").header("Authorization", bearer(Role.ADMIN)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false));
    }
}
