package az.zoobazar.content.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import az.zoobazar.audit.AuditService;
import az.zoobazar.common.ApiException;
import az.zoobazar.content.ContentBlock;
import az.zoobazar.content.ContentBlockRepository;
import az.zoobazar.content.ContentType;
import az.zoobazar.content.admin.AdminContentDtos.BlockRequest;
import az.zoobazar.content.admin.AdminContentDtos.BlockResponse;
import az.zoobazar.content.admin.AdminContentDtos.ReorderRequest;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class AdminContentServiceTest {

    @Mock
    private ContentBlockRepository blocks;

    @Mock
    private AuditService audit;

    private final ObjectMapper mapper = new ObjectMapper();
    private AdminContentService service;

    @BeforeEach
    void setUp() {
        service = new AdminContentService(blocks, mapper, audit);
    }

    private JsonNode hero(String headline) {
        return mapper.createObjectNode().put("headline", headline);
    }

    private BlockRequest request(ContentType type, JsonNode payload) {
        return new BlockRequest(null, type, payload, null, null, null, null);
    }

    private ContentBlock block(ContentType type, int sortOrder) {
        ContentBlock block = new ContentBlock();
        block.setType(type);
        block.setKey(type.name().toLowerCase() + "-" + sortOrder);
        block.setPayload("{\"headline\":\"x\"}");
        block.setSortOrder(sortOrder);
        return block;
    }

    @Test
    void createsAHeroAtTheEndWithAGeneratedKey() {
        when(blocks.existsByKey("hero")).thenReturn(true);
        when(blocks.existsByKey("hero-2")).thenReturn(false);
        when(blocks.findTopByTypeOrderBySortOrderDesc(ContentType.HERO)).thenReturn(Optional.of(block(ContentType.HERO, 4)));
        when(blocks.save(any(ContentBlock.class))).thenAnswer(invocation -> invocation.getArgument(0));

        BlockResponse created = service.create(request(ContentType.HERO, hero("New")));

        assertThat(created.key()).isEqualTo("hero-2");
        assertThat(created.sortOrder()).isEqualTo(5);
        assertThat(created.active()).isTrue();
        assertThat(created.payload().get("headline").asText()).isEqualTo("New");
        verify(audit).record(eq("CONTENT_CREATE"), eq("ContentBlock"), eq(created.id()), isNull(), eq(created));
    }

    @Test
    void rejectsAnInvalidPayloadWithoutSaving() {
        assertThatThrownBy(() -> service.create(request(ContentType.HERO, mapper.createObjectNode())))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("headline");
        verify(blocks, never()).save(any());
        verify(audit, never()).record(anyString(), anyString(), any(), any(), any());
    }

    @Test
    void requiresAKeyForAPage() {
        JsonNode page = mapper.createObjectNode().put("title", "About").put("body", "Text");
        assertThatThrownBy(() -> service.create(request(ContentType.PAGE, page)))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("key");
    }

    @Test
    void rejectsATakenKey() {
        when(blocks.existsByKey("about")).thenReturn(true);
        JsonNode page = mapper.createObjectNode().put("title", "About").put("body", "Text");
        BlockRequest request = new BlockRequest("About", ContentType.PAGE, page, null, null, null, null);
        assertThatThrownBy(() -> service.create(request))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("Key already in use");
    }

    @Test
    void rejectsAScheduleThatEndsBeforeItStarts() {
        when(blocks.existsByKey(anyString())).thenReturn(false);
        when(blocks.findTopByTypeOrderBySortOrderDesc(ContentType.HERO)).thenReturn(Optional.empty());
        Instant start = Instant.parse("2027-01-10T00:00:00Z");
        BlockRequest request = new BlockRequest(null, ContentType.HERO, hero("Sale"), null, null, start, start.minusSeconds(60));
        assertThatThrownBy(() -> service.create(request))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("endsAt");
    }

    @Test
    void updatesScheduleAndDisablesABlock() {
        ContentBlock existing = block(ContentType.HERO, 0);
        when(blocks.findById(existing.getId())).thenReturn(Optional.of(existing));
        Instant start = Instant.parse("2027-01-10T00:00:00Z");
        Instant end = Instant.parse("2027-01-20T00:00:00Z");

        BlockResponse updated = service.update(
                existing.getId(), new BlockRequest(null, ContentType.HERO, hero("Winter"), null, false, start, end));

        assertThat(updated.active()).isFalse();
        assertThat(updated.startsAt()).isEqualTo(start);
        assertThat(updated.endsAt()).isEqualTo(end);
        assertThat(updated.payload().get("headline").asText()).isEqualTo("Winter");
        verify(audit).record(eq("CONTENT_UPDATE"), eq("ContentBlock"), eq(existing.getId()), any(), eq(updated));
    }

    @Test
    void doesNotChangeABlockType() {
        ContentBlock existing = block(ContentType.HERO, 0);
        when(blocks.findById(existing.getId())).thenReturn(Optional.of(existing));
        JsonNode announcement = mapper.createObjectNode().put("message", "Hi");
        assertThatThrownBy(() -> service.update(existing.getId(), request(ContentType.ANNOUNCEMENT, announcement)))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("type");
    }

    @Test
    void reordersEveryBlockOfAType() {
        ContentBlock first = block(ContentType.HERO, 0);
        ContentBlock second = block(ContentType.HERO, 1);
        when(blocks.findByTypeOrderBySortOrderAscCreatedAtAsc(ContentType.HERO)).thenReturn(List.of(first, second));

        List<BlockResponse> reordered = service.reorder(new ReorderRequest(ContentType.HERO, List.of(second.getId(), first.getId())));

        assertThat(reordered).extracting(BlockResponse::id).containsExactly(second.getId(), first.getId());
        assertThat(second.getSortOrder()).isZero();
        assertThat(first.getSortOrder()).isEqualTo(1);
        verify(audit).record(eq("CONTENT_REORDER"), eq("ContentBlock"), isNull(), any(), any());
    }

    @Test
    void refusesAPartialOrDuplicatedOrder() {
        ContentBlock first = block(ContentType.HERO, 0);
        ContentBlock second = block(ContentType.HERO, 1);
        when(blocks.findByTypeOrderBySortOrderAscCreatedAtAsc(ContentType.HERO)).thenReturn(List.of(first, second));

        assertThatThrownBy(() -> service.reorder(new ReorderRequest(ContentType.HERO, List.of(first.getId()))))
                .isInstanceOf(ApiException.class);
        assertThatThrownBy(() -> service.reorder(new ReorderRequest(ContentType.HERO, List.of(first.getId(), first.getId()))))
                .isInstanceOf(ApiException.class);
        assertThatThrownBy(() -> service.reorder(new ReorderRequest(ContentType.HERO, List.of(first.getId(), UUID.randomUUID()))))
                .isInstanceOf(ApiException.class);
        verify(audit, never()).record(anyString(), anyString(), any(), any(), any());
    }

    @Test
    void deletesAndAudits() {
        ContentBlock existing = block(ContentType.MARQUEE, 0);
        when(blocks.findById(existing.getId())).thenReturn(Optional.of(existing));
        service.delete(existing.getId());
        verify(blocks).delete(existing);
        verify(audit).record(eq("CONTENT_DELETE"), eq("ContentBlock"), eq(existing.getId()), any(), isNull());
    }
}
