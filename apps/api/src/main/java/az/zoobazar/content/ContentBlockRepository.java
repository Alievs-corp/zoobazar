package az.zoobazar.content;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ContentBlockRepository extends JpaRepository<ContentBlock, UUID> {

    List<ContentBlock> findByActiveTrueAndTypeInOrderBySortOrderAscCreatedAtAsc(Collection<ContentType> types);

    Optional<ContentBlock> findByKeyAndTypeAndActiveTrue(String key, ContentType type);

    List<ContentBlock> findAllByOrderByTypeAscSortOrderAscCreatedAtAsc();

    List<ContentBlock> findByTypeOrderBySortOrderAscCreatedAtAsc(ContentType type);

    Optional<ContentBlock> findTopByTypeOrderBySortOrderDesc(ContentType type);

    Optional<ContentBlock> findByKey(String key);

    boolean existsByKey(String key);
}
