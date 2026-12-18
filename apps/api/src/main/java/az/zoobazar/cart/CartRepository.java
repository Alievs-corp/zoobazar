package az.zoobazar.cart;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CartRepository extends JpaRepository<Cart, UUID> {

    @EntityGraph(attributePaths = {"items", "items.variant", "items.variant.product", "items.variant.product.vendor"})
    Optional<Cart> findByUserId(UUID userId);
}
