package az.zoobazar.delivery;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DeliveryZoneRepository extends JpaRepository<DeliveryZone, UUID> {

    Optional<DeliveryZone> findFirstByActiveTrueOrderByFeeAsc();

    Optional<DeliveryZone> findByIdAndActiveTrue(UUID id);
}
