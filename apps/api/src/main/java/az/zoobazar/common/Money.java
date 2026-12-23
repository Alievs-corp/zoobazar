package az.zoobazar.common;

import java.math.BigDecimal;
import java.math.RoundingMode;

public final class Money {

    public static final String CURRENCY = "AZN";
    public static final int SCALE = 2;

    private Money() {
    }

    public static BigDecimal of(BigDecimal value) {
        return value == null ? zero() : value.setScale(SCALE, RoundingMode.HALF_UP);
    }

    public static BigDecimal zero() {
        return BigDecimal.ZERO.setScale(SCALE);
    }

    public static BigDecimal percent(BigDecimal base, BigDecimal percent) {
        return of(base.multiply(percent).divide(BigDecimal.valueOf(100), SCALE + 2, RoundingMode.HALF_UP));
    }

    public static BigDecimal min(BigDecimal a, BigDecimal b) {
        return a.compareTo(b) <= 0 ? a : b;
    }
}
