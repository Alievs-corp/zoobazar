package az.zoobazar.content;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ContentBlockRepository extends JpaRepository<ContentBlock, UUID> {

    List<ContentBlock> findByActiveTrueAndTypeInOrderBySortOrderAscCreatedAtAsc(Collection<ContentType> types);

    Optional<ContentBlock> findByKeyAndTypeAndActiveTrue(String key, ContentType type);
}
