package az.zoobazar.content.admin;

import az.zoobazar.audit.AuditService;
import az.zoobazar.common.ApiException;
import az.zoobazar.common.Slugs;
import az.zoobazar.content.ContentBlock;
import az.zoobazar.content.ContentBlockRepository;
import az.zoobazar.content.ContentType;
import az.zoobazar.content.admin.AdminContentDtos.BlockRequest;
import az.zoobazar.content.admin.AdminContentDtos.BlockResponse;
import az.zoobazar.content.admin.AdminContentDtos.ReorderRequest;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminContentService {

    private final ContentBlockRepository blocks;
    private final ObjectMapper mapper;
    private final AuditService audit;

    public AdminContentService(ContentBlockRepository blocks, ObjectMapper mapper, AuditService audit) {
        this.blocks = blocks;
        this.mapper = mapper;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public List<BlockResponse> list(ContentType type) {
        List<ContentBlock> found = type == null
                ? blocks.findAllByOrderByTypeAscSortOrderAscCreatedAtAsc()
                : blocks.findByTypeOrderBySortOrderAscCreatedAtAsc(type);
        return found.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public BlockResponse get(UUID id) {
        return toResponse(find(id));
    }

    @Transactional
    public BlockResponse create(BlockRequest request) {
        ContentPayloadValidator.validate(request.type(), request.payload());
        ContentBlock block = new ContentBlock();
        block.setType(request.type());
        block.setKey(newKey(request));
        block.setSortOrder(request.sortOrder() != null ? request.sortOrder() : nextSortOrder(request.type()));
        apply(block, request);
        ContentBlock saved = blocks.save(block);
        BlockResponse after = toResponse(saved);
        audit.record("CONTENT_CREATE", "ContentBlock", saved.getId(), null, after);
        return after;
    }

    @Transactional
    public BlockResponse update(UUID id, BlockRequest request) {
        ContentBlock block = find(id);
        if (block.getType() != request.type()) {
            throw ApiException.badRequest("Block type cannot be changed");
        }
        ContentPayloadValidator.validate(request.type(), request.payload());
        BlockResponse before = toResponse(block);
        if (request.key() != null && !request.key().isBlank()) {
            String key = Slugs.of(request.key());
            if (!key.equals(block.getKey())) {
                blocks.findByKey(key).filter(other -> !other.getId().equals(id)).ifPresent(other -> {
                    throw ApiException.conflict("Key already in use");
                });
                block.setKey(key);
            }
        }
        if (request.sortOrder() != null) {
            block.setSortOrder(request.sortOrder());
        }
        apply(block, request);
        blocks.flush();
        BlockResponse after = toResponse(block);
        audit.record("CONTENT_UPDATE", "ContentBlock", id, before, after);
        return after;
    }

    @Transactional
    public void delete(UUID id) {
        ContentBlock block = find(id);
        BlockResponse before = toResponse(block);
        blocks.delete(block);
        audit.record("CONTENT_DELETE", "ContentBlock", id, before, null);
    }

    @Transactional
    public List<BlockResponse> reorder(ReorderRequest request) {
        List<ContentBlock> ofType = blocks.findByTypeOrderBySortOrderAscCreatedAtAsc(request.type());
        Map<UUID, ContentBlock> byId = ofType.stream().collect(Collectors.toMap(ContentBlock::getId, Function.identity()));
        if (new HashSet<>(request.ids()).size() != request.ids().size()
                || request.ids().size() != ofType.size()
                || !byId.keySet().containsAll(request.ids())) {
            throw ApiException.badRequest("ids must list every " + request.type() + " block exactly once");
        }
        List<UUID> before = ofType.stream().map(ContentBlock::getId).toList();
        for (int index = 0; index < request.ids().size(); index++) {
            byId.get(request.ids().get(index)).setSortOrder(index);
        }
        blocks.flush();
        audit.record("CONTENT_REORDER", "ContentBlock", null, Map.of("type", request.type(), "ids", before),
                Map.of("type", request.type(), "ids", request.ids()));
        return request.ids().stream().map(byId::get).map(this::toResponse).toList();
    }

    private void apply(ContentBlock block, BlockRequest request) {
        if (request.startsAt() != null && request.endsAt() != null && !request.endsAt().isAfter(request.startsAt())) {
            throw ApiException.badRequest("endsAt must be after startsAt");
        }
        block.setPayload(write(request));
        block.setStartsAt(request.startsAt());
        block.setEndsAt(request.endsAt());
        if (request.active() != null) {
            block.setActive(request.active());
        }
    }

    private String newKey(BlockRequest request) {
        boolean given = request.key() != null && !request.key().isBlank();
        if (request.type() == ContentType.PAGE && !given) {
            throw ApiException.badRequest("A page needs a key, used as its address");
        }
        if (given) {
            String key = Slugs.of(request.key());
            if (blocks.existsByKey(key)) {
                throw ApiException.conflict("Key already in use");
            }
            return key;
        }
        return Slugs.unique(request.type().name().toLowerCase(Locale.ROOT), blocks::existsByKey);
    }

    private int nextSortOrder(ContentType type) {
        return blocks.findTopByTypeOrderBySortOrderDesc(type).map(block -> block.getSortOrder() + 1).orElse(0);
    }

    private ContentBlock find(UUID id) {
        return blocks.findById(id).orElseThrow(() -> ApiException.notFound("Content block not found"));
    }

    private String write(BlockRequest request) {
        try {
            return mapper.writeValueAsString(request.payload());
        } catch (JsonProcessingException e) {
            throw ApiException.badRequest("Payload is not valid JSON");
        }
    }

    private BlockResponse toResponse(ContentBlock block) {
        try {
            return new BlockResponse(
                    block.getId(),
                    block.getKey(),
                    block.getType(),
                    mapper.readTree(block.getPayload()),
                    block.getSortOrder(),
                    block.isActive(),
                    block.getStartsAt(),
                    block.getEndsAt(),
                    block.getCreatedAt(),
                    block.getUpdatedAt());
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Invalid content payload for " + block.getKey(), e);
        }
    }
}
