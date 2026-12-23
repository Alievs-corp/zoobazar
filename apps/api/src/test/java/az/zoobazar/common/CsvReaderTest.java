package az.zoobazar.common;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.Test;

class CsvReaderTest {

    @Test
    void readsPlainRecordsWithEitherLineEnding() {
        assertThat(CsvReader.parse("a,b\r\nc,d\ne,f")).containsExactly(List.of("a", "b"), List.of("c", "d"), List.of("e", "f"));
    }

    @Test
    void readsQuotedFieldsWithDelimitersQuotesAndLineBreaks() {
        String text = "name,description\n\"Kibble, 2 kg\",\"Says \"\"yum\"\"\non two lines\"\n";
        assertThat(CsvReader.parse(text))
                .containsExactly(List.of("name", "description"), List.of("Kibble, 2 kg", "Says \"yum\"\non two lines"));
    }

    @Test
    void keepsEmptyFieldsAndSkipsBlankLines() {
        assertThat(CsvReader.parse("a,,c\n\n,b,\n")).containsExactly(List.of("a", "", "c"), List.of("", "b", ""));
    }

    @Test
    void stripsTheByteOrderMarkAndDetectsSemicolons() {
        assertThat(CsvReader.parse("\uFEFFslug;price\nkibble;9,90"))
                .containsExactly(List.of("slug", "price"), List.of("kibble", "9,90"));
    }

    @Test
    void readsNothingFromAnEmptyFile() {
        assertThat(CsvReader.parse("")).isEmpty();
        assertThat(CsvReader.parse("\uFEFF")).isEmpty();
    }
}
