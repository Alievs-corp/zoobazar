package az.zoobazar.auth;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import az.zoobazar.auth.AuthDtos.AuthResponse;
import az.zoobazar.common.ApiException;
import az.zoobazar.common.GlobalExceptionHandler;
import az.zoobazar.config.AppConfig;
import az.zoobazar.security.JwtAuthenticationFilter;
import az.zoobazar.security.JwtService;
import az.zoobazar.security.Role;
import az.zoobazar.security.SecurityConfig;
import az.zoobazar.security.TokenBlacklist;
import az.zoobazar.support.TestProps;
import az.zoobazar.user.UserResponse;
import az.zoobazar.user.UserStatus;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(controllers = AuthController.class)
@Import({SecurityConfig.class, JwtAuthenticationFilter.class, JwtService.class, AppConfig.class, GlobalExceptionHandler.class})
@TestPropertySource(properties = "app.jwt.secret=" + TestProps.SECRET)
class AuthControllerTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private JwtService jwt;

    @MockBean
    private AuthService auth;

    @MockBean
    private TokenBlacklist blacklist;

    private AuthResponse sampleResponse() {
        UserResponse user = new UserResponse(
                UUID.randomUUID(), "+994501234567", null, null, Role.USER, UserStatus.ACTIVE, "az");
        return new AuthResponse("access", "refresh", "Bearer", 3600, user);
    }

    @Test
    void requestOtpReturnsEnvelope() throws Exception {
        mvc.perform(post("/auth/otp/request")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"phone\":\"+994501234567\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("Code sent"));
        verify(auth).requestOtp("+994501234567");
    }

    @Test
    void requestOtpRejectsBlankPhone() throws Exception {
        mvc.perform(post("/auth/otp/request").contentType(MediaType.APPLICATION_JSON).content("{\"phone\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.data.phone").exists());
    }

    @Test
    void rateLimitSurfacesAs429Envelope() throws Exception {
        doThrow(ApiException.tooMany("Too many code requests, try again later")).when(auth).requestOtp(any());
        mvc.perform(post("/auth/otp/request")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"phone\":\"+994501234567\"}"))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    void verifyReturnsTokens() throws Exception {
        when(auth.verifyOtp("+994501234567", "123456")).thenReturn(sampleResponse());
        mvc.perform(post("/auth/otp/verify")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"phone\":\"+994501234567\",\"code\":\"123456\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.accessToken").value("access"))
                .andExpect(jsonPath("$.data.refreshToken").value("refresh"))
                .andExpect(jsonPath("$.data.user.role").value("USER"));
    }

    @Test
    void verifyRejectsMalformedCode() throws Exception {
        mvc.perform(post("/auth/otp/verify")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"phone\":\"+994501234567\",\"code\":\"12\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.data.code").exists());
    }

    @Test
    void refreshIsPublicAndReturnsTokens() throws Exception {
        when(auth.refresh("old")).thenReturn(sampleResponse());
        mvc.perform(post("/auth/refresh").contentType(MediaType.APPLICATION_JSON).content("{\"refreshToken\":\"old\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.tokenType").value("Bearer"));
    }

    @Test
    void invalidRefreshIs401() throws Exception {
        when(auth.refresh(any())).thenThrow(ApiException.unauthorized("Invalid or expired token"));
        mvc.perform(post("/auth/refresh").contentType(MediaType.APPLICATION_JSON).content("{\"refreshToken\":\"bad\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    void logoutRequiresAuthentication() throws Exception {
        mvc.perform(post("/auth/logout")).andExpect(status().isUnauthorized());
    }

    @Test
    void logoutRevokesBothTokens() throws Exception {
        String access = jwt.issueAccess(UUID.randomUUID(), Role.USER).token();
        mvc.perform(post("/auth/logout")
                        .header("Authorization", "Bearer " + access)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"refreshToken\":\"r\"}"))
                .andExpect(status().isOk());
        verify(auth).logout(eq(access), eq("r"));
    }
}
