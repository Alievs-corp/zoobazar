package az.zoobazar.content.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import az.zoobazar.common.ApiException;
import az.zoobazar.content.ContentType;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class ContentPayloadValidatorTest {

    private final ObjectMapper mapper = new ObjectMapper();

    private JsonNode json(String value) {
        try {
            return mapper.readTree(value.replace('\'', '"'));
        } catch (Exception e) {
            throw new IllegalArgumentException(e);
        }
    }

    private void valid(ContentType type, String payload) {
        assertThatCode(() -> ContentPayloadValidator.validate(type, json(payload))).doesNotThrowAnyException();
    }

    private void rejected(ContentType type, String payload, String fragment) {
        assertThatThrownBy(() -> ContentPayloadValidator.validate(type, json(payload)))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining(fragment);
    }

    @Test
    void acceptsPlainAndTranslatedText() {
        assertThat(ContentPayloadValidator.isText(json("'Salam'"), 100)).isTrue();
        assertThat(ContentPayloadValidator.isText(json("{'az':'Salam','en':''}"), 100)).isTrue();
        assertThat(ContentPayloadValidator.isText(json("{'az':'','en':' '}"), 100)).isFalse();
        assertThat(ContentPayloadValidator.isText(json("{'de':'Hallo'}"), 100)).isFalse();
        assertThat(ContentPayloadValidator.isText(json("{'az':5}"), 100)).isFalse();
        assertThat(ContentPayloadValidator.isText(json("'toolong'"), 3)).isFalse();
    }

    @Test
    void rejectsAPayloadThatIsNotAnObject() {
        rejected(ContentType.HERO, "['headline']", "JSON object");
    }

    @Test
    void hero() {
        valid(ContentType.HERO, "{'headline':{'az':'Yeni','en':'New'},'eyebrow':'','imageUrl':'https://cdn.test/a.webp','productSlug':'salmon'}");
        rejected(ContentType.HERO, "{'eyebrow':'x'}", "headline");
        rejected(ContentType.HERO, "{'headline':'x','imageUrl':'javascript:alert(1)'}", "imageUrl");
    }

    @Test
    void shelf() {
        valid(ContentType.SHELF, "{'title':'New','petType':'SMALL_PET','sort':'newest','size':10,'category':'dry','brand':'wild'}");
        valid(ContentType.SHELF, "{'title':'New'}");
        rejected(ContentType.SHELF, "{'title':'New','petType':'DRAGON'}", "petType");
        rejected(ContentType.SHELF, "{'title':'New','sort':'random'}", "sort");
        rejected(ContentType.SHELF, "{'title':'New','size':21}", "size");
        rejected(ContentType.SHELF, "{'title':'New','size':2.5}", "size");
    }

    @ParameterizedTest
    @ValueSource(strings = {"{}", "{'dark':[],'blue':[]}"})
    void marqueeNeedsText(String payload) {
        rejected(ContentType.MARQUEE, payload, "Marquee needs text");
    }

    @Test
    void marquee() {
        valid(ContentType.MARQUEE, "{'dark':['FREE DELIVERY',{'az':'TƏZƏ','en':'FRESH'}]}");
        rejected(ContentType.MARQUEE, "{'dark':[5]}", "dark");
    }

    @Test
    void announcementAndPage() {
        valid(ContentType.ANNOUNCEMENT, "{'message':{'az':'Pulsuz çatdırılma'}}");
        rejected(ContentType.ANNOUNCEMENT, "{'message':''}", "message");
        valid(ContentType.PAGE, "{'title':'About','body':{'en':'We sell pet food.'}}");
        rejected(ContentType.PAGE, "{'title':'About'}", "body");
    }

    @Test
    void footer() {
        valid(ContentType.FOOTER, "{'tagline':'For pets','links':[{'label':{'az':'Haqqımızda'},'url':'https://zoobazar.az/about'}],'phone':'+994 12 000 00 00'}");
        rejected(ContentType.FOOTER, "{'links':[{'label':'About'}]}", "address");
        rejected(ContentType.FOOTER, "{'links':[{'label':'x','url':'javascript:alert(1)'}]}", "address");
        rejected(ContentType.FOOTER, "{'links':[{'url':'https://zoobazar.az'}]}", "label");
    }
}
