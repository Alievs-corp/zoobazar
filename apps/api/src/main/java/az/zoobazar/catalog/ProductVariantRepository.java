package az.zoobazar.catalog;

import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProductVariantRepository extends JpaRepository<ProductVariant, UUID> {

    boolean existsBySku(String sku);

    @Modifying(flushAutomatically = true)
    @Query("update ProductVariant v set v.stock = v.stock - :quantity "
            + "where v.id = :id and v.active = true and v.stock >= :quantity")
    int reserve(@Param("id") UUID id, @Param("quantity") int quantity);

    @Modifying(flushAutomatically = true)
    @Query("update ProductVariant v set v.stock = v.stock + :quantity where v.id = :id")
    int release(@Param("id") UUID id, @Param("quantity") int quantity);
}
