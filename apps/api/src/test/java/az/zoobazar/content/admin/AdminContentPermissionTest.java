package az.zoobazar.content.admin;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.zoobazar.common.GlobalExceptionHandler;
import az.zoobazar.config.AppConfig;
import az.zoobazar.content.ContentType;
import az.zoobazar.content.admin.AdminContentDtos.BlockResponse;
import az.zoobazar.security.JwtAuthenticationFilter;
import az.zoobazar.security.JwtService;
import az.zoobazar.security.Role;
import az.zoobazar.security.SecurityConfig;
import az.zoobazar.security.TokenBlacklist;
import az.zoobazar.support.TestProps;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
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

@WebMvcTest(controllers = AdminContentController.class)
@Import({SecurityConfig.class, JwtAuthenticationFilter.class, JwtService.class, AppConfig.class, GlobalExceptionHandler.class})
@TestPropertySource(properties = "app.jwt.secret=" + TestProps.SECRET)
class AdminContentPermissionTest {

    private static final String HERO = "{\"type\":\"HERO\",\"payload\":{\"headline\":\"New\"}}";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private JwtService jwt;

    @MockBean
    private AdminContentService content;

    @MockBean
    private TokenBlacklist blacklist;

    @BeforeEach
    void stubService() {
        BlockResponse block = new BlockResponse(UUID.randomUUID(), "hero", ContentType.HERO,
                new ObjectMapper().createObjectNode().put("headline", "New"), 0, true, null, null, null, null);
        when(content.list(any())).thenReturn(List.of(block));
        when(content.create(any())).thenReturn(block);
    }

    private String bearer(Role role) {
        return "Bearer " + jwt.issueAccess(UUID.randomUUID(), role).token();
    }

    @Test
    void requiresAuthentication() throws Exception {
        mvc.perform(get("/admin/content/blocks")).andExpect(status().isUnauthorized());
    }

    @Test
    void shoppersAndVendorsCannotReadOrWriteContent() throws Exception {
        for (Role role : new Role[] {Role.USER, Role.VENDOR}) {
            mvc.perform(get("/admin/content/blocks").header("Authorization", bearer(role)))
                    .andExpect(status().isForbidden());
            mvc.perform(post("/admin/content/blocks")
                            .header("Authorization", bearer(role))
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(HERO))
                    .andExpect(status().isForbidden());
        }
        verify(content, never()).create(any());
    }

    @Test
    void staffAndAdminManageContent() throws Exception {
        for (Role role : new Role[] {Role.STAFF, Role.ADMIN}) {
            mvc.perform(get("/admin/content/blocks").param("type", "HERO").header("Authorization", bearer(role)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data[0].payload.headline").value("New"));
            mvc.perform(post("/admin/content/blocks")
                            .header("Authorization", bearer(role))
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(HERO))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.data.key").value("hero"));
        }
    }

    @Test
    void validatesTheRequestShape() throws Exception {
        mvc.perform(post("/admin/content/blocks")
                        .header("Authorization", bearer(Role.ADMIN))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"payload\":{}}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.data.type").exists());
        mvc.perform(put("/admin/content/blocks/order")
                        .header("Authorization", bearer(Role.ADMIN))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"HERO\",\"ids\":[]}"))
                .andExpect(status().isBadRequest());
    }
}
