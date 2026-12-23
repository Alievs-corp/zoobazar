package az.zoobazar.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import az.zoobazar.common.ApiException;
import az.zoobazar.config.AppProperties;
import az.zoobazar.support.MutableClock;
import az.zoobazar.support.TestProps;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class JwtServiceTest {

    private final MutableClock clock = new MutableClock(Instant.parse("2026-06-01T10:00:00Z"));
    private final JwtService jwt = new JwtService(TestProps.create(), clock);

    @Test
    void accessTokenRoundTripsClaims() {
        UUID id = UUID.randomUUID();
        IssuedToken token = jwt.issueAccess(id, Role.VENDOR);
        TokenClaims claims = jwt.parse(token.token());
        assertThat(claims.userId()).isEqualTo(id);
        assertThat(claims.role()).isEqualTo(Role.VENDOR);
        assertThat(claims.type()).isEqualTo(TokenType.ACCESS);
        assertThat(claims.jti()).isEqualTo(token.jti());
        assertThat(Duration.between(clock.instant(), claims.expiresAt())).isEqualTo(Duration.ofHours(1));
    }

    @Test
    void refreshTokenLivesThirtyDays() {
        IssuedToken token = jwt.issueRefresh(UUID.randomUUID(), Role.USER);
        assertThat(jwt.parse(token.token()).type()).isEqualTo(TokenType.REFRESH);
        assertThat(Duration.between(clock.instant(), token.expiresAt())).isEqualTo(Duration.ofDays(30));
    }

    @Test
    void expiredTokenIsRejected() {
        IssuedToken token = jwt.issueAccess(UUID.randomUUID(), Role.USER);
        clock.advance(Duration.ofHours(1).plusSeconds(1));
        assertThatThrownBy(() -> jwt.parse(token.token())).isInstanceOf(ApiException.class);
    }

    @Test
    void tamperedTokenIsRejected() {
        String token = jwt.issueAccess(UUID.randomUUID(), Role.USER).token();
        assertThatThrownBy(() -> jwt.parse(token.substring(0, token.length() - 3) + "abc"))
                .isInstanceOf(ApiException.class);
        assertThatThrownBy(() -> jwt.parse("not-a-token")).isInstanceOf(ApiException.class);
    }

    @Test
    void tokenSignedWithAnotherKeyIsRejected() {
        AppProperties base = TestProps.create();
        AppProperties other = new AppProperties(
                new AppProperties.Jwt("another-secret-another-secret-another-secret", Duration.ofHours(1), Duration.ofDays(30)),
                base.otp(),
                base.cors(),
                base.payment(),
                base.admin());
        String foreign = new JwtService(other, clock).issueAccess(UUID.randomUUID(), Role.ADMIN).token();
        assertThatThrownBy(() -> jwt.parse(foreign)).isInstanceOf(ApiException.class);
    }

    @Test
    void shortSecretIsRefusedAtStartup() {
        AppProperties base = TestProps.create();
        AppProperties weak = new AppProperties(
                new AppProperties.Jwt("short", Duration.ofHours(1), Duration.ofDays(30)),
                base.otp(),
                new AppProperties.Cors(List.of()),
                base.payment(),
                base.admin());
        assertThatThrownBy(() -> new JwtService(weak, clock)).isInstanceOf(IllegalStateException.class);
    }
}
