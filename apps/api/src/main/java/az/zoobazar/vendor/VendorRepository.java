package az.zoobazar.vendor;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface VendorRepository extends JpaRepository<Vendor, UUID> {

    Optional<Vendor> findByOwnerId(UUID ownerId);

    Optional<Vendor> findBySlug(String slug);
}
