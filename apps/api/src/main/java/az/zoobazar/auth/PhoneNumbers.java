package az.zoobazar.auth;

import az.zoobazar.common.ApiException;
import java.util.regex.Pattern;

public final class PhoneNumbers {

    private static final Pattern E164 = Pattern.compile("^\\+[1-9]\\d{7,14}$");

    private PhoneNumbers() {
    }

    public static String normalize(String raw) {
        if (raw == null) {
            throw ApiException.badRequest("Phone number is required");
        }
        String cleaned = raw.replaceAll("[\\s\\-()]", "");
        if (!E164.matcher(cleaned).matches()) {
            throw ApiException.badRequest("Phone number must be in international format");
        }
        return cleaned;
    }
}
