package az.zoobazar.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import az.zoobazar.common.ApiException;
import az.zoobazar.support.InMemoryCacheStore;
import az.zoobazar.support.MutableClock;
import az.zoobazar.support.TestProps;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

class OtpServiceTest {

    private static final String PHONE = "+994501234567";

    private MutableClock clock;
    private InMemoryCacheStore cache;
    private List<String> sent;
    private OtpService otp;

    @BeforeEach
    void setUp() {
        clock = new MutableClock(Instant.parse("2026-06-01T10:00:00Z"));
        cache = new InMemoryCacheStore(clock);
        sent = new ArrayList<>();
        otp = new OtpService(cache, (phone, code) -> sent.add(code), TestProps.create());
    }

    private static void assertStatus(Runnable action, HttpStatus status) {
        assertThatThrownBy(action::run)
                .isInstanceOfSatisfying(ApiException.class, e -> assertThat(e.getStatus()).isEqualTo(status));
    }

    @Test
    void correctCodeVerifiesAndIsSingleUse() {
        otp.request(PHONE);
        String code = sent.get(0);
        assertThat(code).hasSize(6).containsOnlyDigits();
        otp.verify(PHONE, code);
        assertStatus(() -> otp.verify(PHONE, code), HttpStatus.BAD_REQUEST);
    }

    @Test
    void codeIsStoredHashedNotInPlainText() {
        otp.request(PHONE);
        String stored = cache.get("otp:code:" + PHONE).orElseThrow();
        assertThat(stored).isNotEqualTo(sent.get(0)).hasSize(64);
    }

    @Test
    void codeExpiresAfterTtl() {
        otp.request(PHONE);
        clock.advance(Duration.ofMinutes(5).plusSeconds(1));
        assertStatus(() -> otp.verify(PHONE, sent.get(0)), HttpStatus.BAD_REQUEST);
    }

    @Test
    void codeStillValidJustBeforeTtl() {
        otp.request(PHONE);
        clock.advance(Duration.ofMinutes(4).plusSeconds(59));
        otp.verify(PHONE, sent.get(0));
    }

    @Test
    void wrongCodesAreCountedAndLockTheCode() {
        otp.request(PHONE);
        String right = sent.get(0);
        String wrong = right.equals("000000") ? "111111" : "000000";
        for (int i = 0; i < 3; i++) {
            assertStatus(() -> otp.verify(PHONE, wrong), HttpStatus.BAD_REQUEST);
        }
        assertStatus(() -> otp.verify(PHONE, right), HttpStatus.TOO_MANY_REQUESTS);
        assertStatus(() -> otp.verify(PHONE, right), HttpStatus.BAD_REQUEST);
    }

    @Test
    void newRequestResetsAttempts() {
        otp.request(PHONE);
        String wrong = sent.get(0).equals("000000") ? "111111" : "000000";
        assertStatus(() -> otp.verify(PHONE, wrong), HttpStatus.BAD_REQUEST);
        assertStatus(() -> otp.verify(PHONE, wrong), HttpStatus.BAD_REQUEST);
        otp.request(PHONE);
        otp.verify(PHONE, sent.get(1));
    }

    @Test
    void requestsAreRateLimitedPerPhoneWindow() {
        for (int i = 0; i < 3; i++) {
            otp.request(PHONE);
        }
        assertStatus(() -> otp.request(PHONE), HttpStatus.TOO_MANY_REQUESTS);
        otp.request("+994509999999");
        clock.advance(Duration.ofMinutes(10).plusSeconds(1));
        otp.request(PHONE);
        assertThat(sent).hasSize(5);
    }

    @Test
    void verifyWithoutRequestFails() {
        assertStatus(() -> otp.verify(PHONE, "123456"), HttpStatus.BAD_REQUEST);
    }

    @Test
    void phoneNumbersAreNormalizedAndValidated() {
        assertThat(PhoneNumbers.normalize("+994 (50) 123-45-67")).isEqualTo(PHONE);
        assertStatus(() -> PhoneNumbers.normalize("0501234567"), HttpStatus.BAD_REQUEST);
        assertStatus(() -> PhoneNumbers.normalize("+99"), HttpStatus.BAD_REQUEST);
    }
}
