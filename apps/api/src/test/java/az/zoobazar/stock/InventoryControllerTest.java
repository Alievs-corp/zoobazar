package az.zoobazar.stock;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.zoobazar.common.GlobalExceptionHandler;
import az.zoobazar.common.PageResponse;
import az.zoobazar.config.AppConfig;
import az.zoobazar.security.JwtAuthenticationFilter;
import az.zoobazar.security.JwtService;
import az.zoobazar.security.Role;
import az.zoobazar.security.SecurityConfig;
import az.zoobazar.security.TokenBlacklist;
import az.zoobazar.support.TestProps;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(controllers = InventoryController.class)
@Import({SecurityConfig.class, JwtAuthenticationFilter.class, JwtService.class, AppConfig.class, GlobalExceptionHandler.class})
@TestPropertySource(properties = "app.jwt.secret=" + TestProps.SECRET)
class InventoryControllerTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private JwtService jwt;

    @MockBean
    private InventoryService inventory;

    @MockBean
    private TokenBlacklist blacklist;

    private final String variantPath = "/admin/inventory/" + UUID.randomUUID();

    private String bearer(Role role) {
        return "Bearer " + jwt.issueAccess(UUID.randomUUID(), role).token();
    }

    @Test
    void onlyPanelRolesCanReadInventory() throws Exception {
        when(inventory.list(any(), any(), any(), any(), anyInt(), anyInt()))
                .thenReturn(new PageResponse<>(List.of(), 0, 20, 0, 0));
        mvc.perform(get("/admin/inventory")).andExpect(status().isUnauthorized());
        mvc.perform(get("/admin/inventory").header("Authorization", bearer(Role.USER))).andExpect(status().isForbidden());
        for (Role role : new Role[] {Role.VENDOR, Role.STAFF, Role.ADMIN}) {
            mvc.perform(get("/admin/inventory?level=LOW").header("Authorization", bearer(role)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.content").isArray());
        }
    }

    @Test
    void shoppersCannotAdjustStock() throws Exception {
        mvc.perform(post(variantPath + "/adjustments")
                        .header("Authorization", bearer(Role.USER))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"delta\":5,\"reason\":\"RECEIVED\"}"))
                .andExpect(status().isForbidden());
        verify(inventory, never()).adjust(any(), any(), any());
    }

    @Test
    void adjustmentAndThresholdBodiesAreValidated() throws Exception {
        String admin = bearer(Role.ADMIN);
        mvc.perform(post(variantPath + "/adjustments")
                        .header("Authorization", admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"note\":\"x\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.data.delta").exists())
                .andExpect(jsonPath("$.data.reason").exists());
        mvc.perform(put(variantPath + "/threshold")
                        .header("Authorization", admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"lowStockThreshold\":-1}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.data.lowStockThreshold").exists());
    }
}
