package az.zoobazar.content.admin;

import az.zoobazar.catalog.PetType;
import az.zoobazar.common.ApiException;
import az.zoobazar.content.ContentType;
import com.fasterxml.jackson.databind.JsonNode;
import java.util.Arrays;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

public final class ContentPayloadValidator {

    public static final List<String> LANGUAGES = List.of("az", "en", "ru");
    public static final int MAX_SHELF_SIZE = 20;

    private static final Set<String> PET_TYPES = Arrays.stream(PetType.values()).map(Enum::name).collect(Collectors.toSet());
    private static final Set<String> SHELF_SORTS = Set.of("newest", "popular", "rating", "price_asc", "price_desc");
    private static final List<String> WEB_SCHEMES = List.of("https:", "http:");
    private static final int MAX_TEXT = 2000;
    private static final int MAX_PAGE_BODY = 100_000;
    private static final int MAX_LIST = 50;

    private ContentPayloadValidator() {
    }

    public static void validate(ContentType type, JsonNode payload) {
        if (payload == null || !payload.isObject()) {
            throw invalid("Payload must be a JSON object");
        }
        switch (type) {
            case HERO -> {
                requireText(payload, "headline", MAX_TEXT);
                optionalText(payload, "eyebrow", MAX_TEXT);
                optionalText(payload, "accent", MAX_TEXT);
                optionalWebAddress(payload, "imageUrl");
                optionalString(payload, "productSlug");
            }
            case SHELF -> {
                requireText(payload, "title", MAX_TEXT);
                optionalChoice(payload, "petType", PET_TYPES);
                optionalChoice(payload, "sort", SHELF_SORTS);
                optionalString(payload, "category");
                optionalString(payload, "brand");
                optionalSize(payload);
            }
            case MARQUEE -> {
                int dark = textList(payload, "dark");
                int blue = textList(payload, "blue");
                if (dark + blue == 0) {
                    throw invalid("Marquee needs text in dark or blue");
                }
            }
            case ANNOUNCEMENT -> requireText(payload, "message", MAX_TEXT);
            case FOOTER -> {
                optionalText(payload, "tagline", MAX_TEXT);
                optionalText(payload, "copyright", MAX_TEXT);
                optionalString(payload, "phone");
                optionalString(payload, "email");
                footerLinks(payload);
            }
            case PAGE -> {
                requireText(payload, "title", MAX_TEXT);
                requireText(payload, "body", MAX_PAGE_BODY);
            }
        }
    }

    public static boolean isText(JsonNode value, int maxLength) {
        if (value == null || value.isNull()) {
            return false;
        }
        if (value.isTextual()) {
            return !value.asText().isBlank() && value.asText().length() <= maxLength;
        }
        if (!value.isObject() || value.isEmpty()) {
            return false;
        }
        boolean any = false;
        Iterator<Map.Entry<String, JsonNode>> fields = value.fields();
        while (fields.hasNext()) {
            Map.Entry<String, JsonNode> field = fields.next();
            if (!LANGUAGES.contains(field.getKey()) || !field.getValue().isTextual()) {
                return false;
            }
            String text = field.getValue().asText();
            if (text.length() > maxLength) {
                return false;
            }
            any = any || !text.isBlank();
        }
        return any;
    }

    private static void requireText(JsonNode payload, String field, int maxLength) {
        if (!isText(payload.get(field), maxLength)) {
            throw invalid(field + " must be text, or text per language (az, en, ru), up to " + maxLength + " characters");
        }
    }

    private static void optionalText(JsonNode payload, String field, int maxLength) {
        JsonNode value = payload.get(field);
        if (value != null && !value.isNull() && !(value.isTextual() && value.asText().isEmpty())) {
            requireText(payload, field, maxLength);
        }
    }

    private static void optionalString(JsonNode payload, String field) {
        JsonNode value = payload.get(field);
        if (value != null && !value.isNull() && (!value.isTextual() || value.asText().length() > MAX_TEXT)) {
            throw invalid(field + " must be a string");
        }
    }

    private static void optionalWebAddress(JsonNode payload, String field) {
        optionalString(payload, field);
        JsonNode value = payload.get(field);
        if (value != null && value.isTextual() && !value.asText().isBlank() && !isWebAddress(value.asText())) {
            throw invalid(field + " must be an http or https address");
        }
    }

    private static void optionalChoice(JsonNode payload, String field, Set<String> choices) {
        JsonNode value = payload.get(field);
        if (value != null && !value.isNull() && (!value.isTextual() || !choices.contains(value.asText()))) {
            throw invalid(field + " must be one of " + choices.stream().sorted().toList());
        }
    }

    private static void optionalSize(JsonNode payload) {
        JsonNode value = payload.get("size");
        if (value != null && !value.isNull()
                && (!value.canConvertToInt() || !value.isIntegralNumber() || value.asInt() < 1 || value.asInt() > MAX_SHELF_SIZE)) {
            throw invalid("size must be a whole number from 1 to " + MAX_SHELF_SIZE);
        }
    }

    private static int textList(JsonNode payload, String field) {
        JsonNode value = payload.get(field);
        if (value == null || value.isNull()) {
            return 0;
        }
        if (!value.isArray() || value.size() > MAX_LIST) {
            throw invalid(field + " must be a list of up to " + MAX_LIST + " texts");
        }
        for (JsonNode entry : value) {
            if (!isText(entry, MAX_TEXT)) {
                throw invalid(field + " must contain only text, or text per language (az, en, ru)");
            }
        }
        return value.size();
    }

    private static void footerLinks(JsonNode payload) {
        JsonNode links = payload.get("links");
        if (links == null || links.isNull()) {
            return;
        }
        if (!links.isArray() || links.size() > MAX_LIST) {
            throw invalid("links must be a list of up to " + MAX_LIST + " links");
        }
        for (JsonNode link : links) {
            if (!link.isObject() || !isText(link.get("label"), MAX_TEXT)) {
                throw invalid("Every link needs a label");
            }
            JsonNode url = link.get("url");
            if (url == null || !url.isTextual() || !isWebAddress(url.asText())) {
                throw invalid("Every link needs an http or https address");
            }
        }
    }

    private static boolean isWebAddress(String value) {
        String lower = value.trim().toLowerCase(Locale.ROOT);
        return lower.length() <= MAX_TEXT && WEB_SCHEMES.stream().anyMatch(scheme -> lower.startsWith(scheme) && lower.length() > scheme.length());
    }

    private static ApiException invalid(String message) {
        return ApiException.badRequest(message);
    }
}
