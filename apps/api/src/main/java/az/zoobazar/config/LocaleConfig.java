package az.zoobazar.config;

import az.zoobazar.common.Translations;
import java.util.Locale;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.LocaleResolver;
import org.springframework.web.servlet.i18n.AcceptHeaderLocaleResolver;

@Configuration
public class LocaleConfig {

    @Bean
    public LocaleResolver localeResolver() {
        AcceptHeaderLocaleResolver resolver = new AcceptHeaderLocaleResolver();
        resolver.setSupportedLocales(Translations.LANGUAGES.stream().map(Locale::of).toList());
        resolver.setDefaultLocale(Locale.of(Translations.DEFAULT_LANGUAGE));
        return resolver;
    }
}
