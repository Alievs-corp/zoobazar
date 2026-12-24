package az.zoobazar.catalog;

import jakarta.persistence.LockModeType;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProductVariantRepository
        extends JpaRepository<ProductVariant, UUID>, JpaSpecificationExecutor<ProductVariant> {

    @EntityGraph(attributePaths = {"product", "product.vendor"})
    Page<ProductVariant> findAll(Specification<ProductVariant> spec, Pageable pageable);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select v from ProductVariant v where v.id = :id")
    Optional<ProductVariant> findByIdForUpdate(@Param("id") UUID id);

    boolean existsBySku(String sku);

    @Modifying(flushAutomatically = true)
    @Query("update ProductVariant v set v.stock = v.stock - :quantity "
            + "where v.id = :id and v.active = true and v.stock >= :quantity")
    int reserve(@Param("id") UUID id, @Param("quantity") int quantity);

    @Modifying(flushAutomatically = true)
    @Query("update ProductVariant v set v.stock = v.stock + :quantity where v.id = :id")
    int release(@Param("id") UUID id, @Param("quantity") int quantity);
}
