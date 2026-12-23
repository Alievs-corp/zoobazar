package az.zoobazar.common;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Map;
import org.junit.jupiter.api.Test;

class TranslationsTest {

    @Test
    void keepsOnlyFilledLanguagesTrimmed() {
        assertThat(Translations.of(" Yem ", "", null)).containsExactly(Map.entry("az", "Yem"));
    }

    @Test
    void resolvesTheLanguageThenAzEnRuThenTheFallback() {
        Map<String, String> text = Map.of("az", "Yem", "ru", "Корм");
        assertThat(Translations.resolve(text, "column", "ru")).isEqualTo("Корм");
        assertThat(Translations.resolve(text, "column", "en")).isEqualTo("Yem");
        assertThat(Translations.resolve(Map.of("ru", "Корм"), "column", "en")).isEqualTo("Корм");
        assertThat(Translations.resolve(Map.of(), "column", "en")).isEqualTo("column");
        assertThat(Translations.resolve(null, "column", null)).isEqualTo("column");
    }

    @Test
    void usesAzerbaijaniOutsideARequest() {
        assertThat(Translations.forRequest(Map.of("az", "Yem", "en", "Food"), "column")).isEqualTo("Yem");
    }

    @Test
    void fillsAzerbaijaniFromTheColumnForRowsWrittenBeforeTranslations() {
        assertThat(Translations.withFallback(Map.of(), "Yem")).containsExactly(Map.entry("az", "Yem"));
        assertThat(Translations.withFallback(Map.of("en", "Food"), "Yem")).containsExactly(Map.entry("en", "Food"));
        assertThat(Translations.withFallback(null, null)).isEmpty();
    }
}
