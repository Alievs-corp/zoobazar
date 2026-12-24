package az.zoobazar.stock;

import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface StockAdjustmentRepository extends JpaRepository<StockAdjustment, UUID> {

    @EntityGraph(attributePaths = "actor")
    Page<StockAdjustment> findByVariantIdOrderByCreatedAtDescIdDesc(UUID variantId, Pageable pageable);
}
