package az.zoobazar.catalog;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

public interface ProductRepository extends JpaRepository<Product, UUID>, JpaSpecificationExecutor<Product> {

    boolean existsBySlug(String slug);

    boolean existsByCategoryId(UUID categoryId);

    boolean existsByBrandId(UUID brandId);

    @Query("select p.category.id as id, count(p) as total from Product p group by p.category.id")
    List<IdCount> countByCategory();

    @Query("select p.brand.id as id, count(p) as total from Product p where p.brand is not null group by p.brand.id")
    List<IdCount> countByBrand();

    @EntityGraph(attributePaths = {"category", "brand", "vendor"})
    Page<Product> findAll(Specification<Product> spec, Pageable pageable);

    @EntityGraph(attributePaths = {"category", "brand", "vendor", "variants"})
    Optional<Product> findBySlugAndStatus(String slug, ProductStatus status);

    @EntityGraph(attributePaths = {"category", "brand", "vendor", "variants"})
    Optional<Product> findWithDetailsById(UUID id);
}
