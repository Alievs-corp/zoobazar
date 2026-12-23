package az.zoobazar.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import az.zoobazar.auth.AuthDtos.AuthResponse;
import az.zoobazar.common.ApiException;
import az.zoobazar.security.JwtService;
import az.zoobazar.security.Role;
import az.zoobazar.security.TokenBlacklist;
import az.zoobazar.security.TokenClaims;
import az.zoobazar.support.InMemoryCacheStore;
import az.zoobazar.support.MutableClock;
import az.zoobazar.support.TestProps;
import az.zoobazar.user.User;
import az.zoobazar.user.UserService;
import az.zoobazar.user.UserStatus;
import java.time.Instant;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    private static final String PHONE = "+994501234567";

    @Mock
    private OtpService otp;

    @Mock
    private UserService users;

    private JwtService jwt;
    private TokenBlacklist blacklist;
    private AuthService auth;
    private User user;

    @BeforeEach
    void setUp() {
        MutableClock clock = new MutableClock(Instant.parse("2026-06-01T10:00:00Z"));
        jwt = new JwtService(TestProps.create(), clock);
        blacklist = new TokenBlacklist(new InMemoryCacheStore(clock), clock);
        auth = new AuthService(otp, users, jwt, blacklist);
        user = new User();
        user.setPhone(PHONE);
        user.setRole(Role.USER);
    }

    @Test
    void verifyIssuesAccessAndRefreshTokens() {
        when(users.findOrCreateByPhone(PHONE)).thenReturn(user);
        AuthResponse response = auth.verifyOtp(PHONE, "123456");
        verify(otp).verify(PHONE, "123456");
        assertThat(response.tokenType()).isEqualTo("Bearer");
        assertThat(response.expiresIn()).isEqualTo(3600);
        assertThat(jwt.parse(response.accessToken()).userId()).isEqualTo(user.getId());
        assertThat(jwt.parse(response.refreshToken()).userId()).isEqualTo(user.getId());
    }

    @Test
    void refreshRotatesAndOldRefreshTokenCannotBeReused() {
        when(users.findOrCreateByPhone(PHONE)).thenReturn(user);
        when(users.get(user.getId())).thenReturn(user);
        AuthResponse first = auth.verifyOtp(PHONE, "123456");
        AuthResponse second = auth.refresh(first.refreshToken());
        assertThat(second.refreshToken()).isNotEqualTo(first.refreshToken());
        assertThatThrownBy(() -> auth.refresh(first.refreshToken()))
                .isInstanceOfSatisfying(ApiException.class, e -> assertThat(e.getStatus()).isEqualTo(HttpStatus.UNAUTHORIZED));
        auth.refresh(second.refreshToken());
    }

    @Test
    void accessTokenCannotBeUsedToRefresh() {
        when(users.findOrCreateByPhone(PHONE)).thenReturn(user);
        AuthResponse response = auth.verifyOtp(PHONE, "123456");
        assertThatThrownBy(() -> auth.refresh(response.accessToken())).isInstanceOf(ApiException.class);
    }

    @Test
    void logoutRevokesAccessAndRefreshTokens() {
        when(users.findOrCreateByPhone(PHONE)).thenReturn(user);
        AuthResponse response = auth.verifyOtp(PHONE, "123456");
        TokenClaims access = jwt.parse(response.accessToken());
        TokenClaims refresh = jwt.parse(response.refreshToken());
        auth.logout(response.accessToken(), response.refreshToken());
        assertThat(blacklist.isRevoked(access.jti())).isTrue();
        assertThat(blacklist.isRevoked(refresh.jti())).isTrue();
        assertThatThrownBy(() -> auth.refresh(response.refreshToken())).isInstanceOf(ApiException.class);
    }

    @Test
    void blockedUserGetsNoTokens() {
        user.setStatus(UserStatus.BLOCKED);
        when(users.findOrCreateByPhone(PHONE)).thenReturn(user);
        assertThatThrownBy(() -> auth.verifyOtp(PHONE, "123456"))
                .isInstanceOfSatisfying(ApiException.class, e -> assertThat(e.getStatus()).isEqualTo(HttpStatus.FORBIDDEN));
    }
}
