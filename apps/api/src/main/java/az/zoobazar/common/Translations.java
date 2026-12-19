package az.zoobazar.common;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.context.i18n.LocaleContextHolder;
import org.springframework.web.context.request.RequestContextHolder;

public final class Translations {

    public static final List<String> LANGUAGES = List.of("az", "en", "ru");
    public static final String DEFAULT_LANGUAGE = "az";

    private Translations() {
    }

    public static Map<String, String> of(String az, String en, String ru) {
        Map<String, String> translations = new LinkedHashMap<>();
        put(translations, "az", az);
        put(translations, "en", en);
        put(translations, "ru", ru);
        return translations;
    }

    public static String primary(Map<String, String> translations) {
        return resolve(translations, null, DEFAULT_LANGUAGE);
    }

    public static String resolve(Map<String, String> translations, String fallback, String language) {
        String requested = language == null ? DEFAULT_LANGUAGE : language.toLowerCase(Locale.ROOT);
        if (translations != null) {
            String exact = translations.get(requested);
            if (exact != null && !exact.isBlank()) {
                return exact;
            }
            for (String candidate : LANGUAGES) {
                String value = translations.get(candidate);
                if (value != null && !value.isBlank()) {
                    return value;
                }
            }
        }
        return fallback;
    }

    public static String forRequest(Map<String, String> translations, String fallback) {
        return resolve(translations, fallback, requestLanguage());
    }

    public static Map<String, String> withFallback(Map<String, String> translations, String fallback) {
        Map<String, String> result = new LinkedHashMap<>();
        if (translations != null) {
            LANGUAGES.forEach(language -> put(result, language, translations.get(language)));
        }
        if (result.isEmpty() && fallback != null && !fallback.isBlank()) {
            result.put(DEFAULT_LANGUAGE, fallback);
        }
        return result;
    }

    static String requestLanguage() {
        if (RequestContextHolder.getRequestAttributes() == null) {
            return DEFAULT_LANGUAGE;
        }
        String language = LocaleContextHolder.getLocale().getLanguage();
        return LANGUAGES.contains(language) ? language : DEFAULT_LANGUAGE;
    }

    private static void put(Map<String, String> translations, String language, String value) {
        if (value != null && !value.isBlank()) {
            translations.put(language, value.trim());
        }
    }
}
