package az.zoobazar.support;

import az.zoobazar.config.AppProperties;
import java.time.Duration;
import java.util.List;

public final class TestProps {

    public static final String SECRET = "test-secret-test-secret-test-secret-0123456789";

    private TestProps() {
    }

    public static AppProperties create() {
        return new AppProperties(
                new AppProperties.Jwt(SECRET, Duration.ofHours(1), Duration.ofDays(30)),
                new AppProperties.Otp(Duration.ofMinutes(5), 3, 3, Duration.ofMinutes(10), 6),
                new AppProperties.Cors(List.of("http://localhost:5173")),
                new AppProperties.Payment(
                        Duration.ofMinutes(15),
                        new AppProperties.Epoint(false, "public", "private", "https://epoint.test", "", "", "")),
                new AppProperties.Admin(null, null));
    }

    public static AppProperties sandbox() {
        AppProperties base = create();
        return new AppProperties(
                base.jwt(),
                base.otp(),
                base.cors(),
                new AppProperties.Payment(
                        Duration.ofMinutes(15), new AppProperties.Epoint(true, null, null, "https://epoint.test", "", "", "")),
                base.admin());
    }
}
