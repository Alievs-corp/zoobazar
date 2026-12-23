package az.zoobazar.security;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.zoobazar.catalog.admin.AdminBrandController;
import az.zoobazar.catalog.admin.AdminBrandService;
import az.zoobazar.catalog.admin.AdminCatalogDtos.AdminCategory;
import az.zoobazar.catalog.admin.AdminCategoryController;
import az.zoobazar.catalog.admin.AdminCategoryService;
import az.zoobazar.catalog.admin.AdminProductController;
import az.zoobazar.catalog.admin.AdminProductService;
import az.zoobazar.common.GlobalExceptionHandler;
import az.zoobazar.common.PageResponse;
import az.zoobazar.config.AppConfig;
import az.zoobazar.support.TestProps;
import az.zoobazar.user.MeController;
import az.zoobazar.user.User;
import az.zoobazar.user.UserService;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(controllers = {
        AdminCategoryController.class, AdminBrandController.class, AdminProductController.class, MeController.class})
@Import({SecurityConfig.class, JwtAuthenticationFilter.class, JwtService.class, AppConfig.class, GlobalExceptionHandler.class})
@TestPropertySource(properties = "app.jwt.secret=" + TestProps.SECRET)
class AdminPermissionTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private JwtService jwt;

    @MockBean
    private AdminCategoryService categories;

    @MockBean
    private AdminBrandService brands;

    @MockBean
    private AdminProductService products;

    @MockBean
    private UserService users;

    @MockBean
    private TokenBlacklist blacklist;

    @BeforeEach
    void stubServices() {
        when(products.list(any(), any(), any(), any(), anyInt(), anyInt()))
                .thenReturn(new PageResponse<>(List.of(), 0, 20, 0, 0));
        when(categories.create(any()))
                .thenReturn(new AdminCategory(UUID.randomUUID(), null, "Dogs", Map.of("az", "Dogs"), "dogs", null, null, 0, true, 0));
        when(users.get(any())).thenReturn(new User());
    }

    private String bearer(Role role) {
        return "Bearer " + jwt.issueAccess(UUID.randomUUID(), role).token();
    }

    @Test
    void adminRoutesRequireAuthentication() throws Exception {
        mvc.perform(get("/admin/products")).andExpect(status().isUnauthorized()).andExpect(jsonPath("$.success").value(false));
        mvc.perform(get("/admin/categories")).andExpect(status().isUnauthorized());
    }

    @Test
    void shopperRoleIsForbiddenFromAdmin() throws Exception {
        mvc.perform(get("/admin/products").header("Authorization", bearer(Role.USER)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.success").value(false));
        mvc.perform(get("/admin/categories").header("Authorization", bearer(Role.USER)))
                .andExpect(status().isForbidden());
    }

    @Test
    void vendorStaffAndAdminCanReadAdminProducts() throws Exception {
        for (Role role : new Role[] {Role.VENDOR, Role.STAFF, Role.ADMIN}) {
            mvc.perform(get("/admin/products").header("Authorization", bearer(role)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.content").isArray())
                    .andExpect(jsonPath("$.data.page").value(0))
                    .andExpect(jsonPath("$.data.totalElements").value(0));
        }
    }

    @Test
    void vendorCannotWriteCategories() throws Exception {
        mvc.perform(post("/admin/categories")
                        .header("Authorization", bearer(Role.VENDOR))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":{\"az\":\"Dogs\"}}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void staffAndAdminCanWriteCategories() throws Exception {
        for (Role role : new Role[] {Role.STAFF, Role.ADMIN}) {
            mvc.perform(post("/admin/categories")
                            .header("Authorization", bearer(role))
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"name\":{\"az\":\"Dogs\"}}"))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.data.slug").value("dogs"));
        }
    }

    @Test
    void vendorCanReadButNotReorderBrandsOrCategories() throws Exception {
        mvc.perform(get("/admin/brands").header("Authorization", bearer(Role.VENDOR))).andExpect(status().isOk());
        mvc.perform(put("/admin/brands/order")
                        .header("Authorization", bearer(Role.VENDOR))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"ids\":[\"" + UUID.randomUUID() + "\"]}"))
                .andExpect(status().isForbidden());
        mvc.perform(put("/admin/categories/order")
                        .header("Authorization", bearer(Role.VENDOR))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"items\":[{\"id\":\"" + UUID.randomUUID() + "\",\"sortOrder\":0}]}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void staffCanReorderCategories() throws Exception {
        mvc.perform(put("/admin/categories/order")
                        .header("Authorization", bearer(Role.STAFF))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"items\":[{\"id\":\"" + UUID.randomUUID() + "\",\"sortOrder\":0}]}"))
                .andExpect(status().isOk());
    }

    @Test
    void categoryWithoutAzerbaijaniNameIsRejected() throws Exception {
        mvc.perform(post("/admin/categories")
                        .header("Authorization", bearer(Role.ADMIN))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":{\"en\":\"Dogs\"}}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void refreshTokenIsNotAcceptedAsAccessToken() throws Exception {
        String refresh = jwt.issueRefresh(UUID.randomUUID(), Role.ADMIN).token();
        mvc.perform(get("/admin/products").header("Authorization", "Bearer " + refresh))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void revokedAccessTokenIsRejected() throws Exception {
        IssuedToken token = jwt.issueAccess(UUID.randomUUID(), Role.ADMIN);
        when(blacklist.isRevoked(token.jti())).thenReturn(true);
        mvc.perform(get("/admin/products").header("Authorization", "Bearer " + token.token()))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void shopperEndpointsNeedAnyValidToken() throws Exception {
        mvc.perform(get("/me")).andExpect(status().isUnauthorized());
        mvc.perform(get("/me").header("Authorization", bearer(Role.USER))).andExpect(status().isOk());
    }
}
