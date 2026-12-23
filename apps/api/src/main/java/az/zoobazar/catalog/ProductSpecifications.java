package az.zoobazar.catalog;

import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.springframework.data.jpa.domain.Specification;

public final class ProductSpecifications {

    private ProductSpecifications() {
    }

    public static Specification<Product> matching(ProductFilter filter) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (filter.status() != null) {
                predicates.add(cb.equal(root.get("status"), filter.status()));
            }
            if (filter.categoryIds() != null && !filter.categoryIds().isEmpty()) {
                predicates.add(root.get("category").get("id").in(filter.categoryIds()));
            }
            if (filter.petType() != null) {
                predicates.add(cb.equal(root.get("petType"), filter.petType()));
            }
            if (filter.brandId() != null) {
                predicates.add(cb.equal(root.get("brand").get("id"), filter.brandId()));
            }
            if (filter.vendorId() != null) {
                predicates.add(cb.equal(root.get("vendor").get("id"), filter.vendorId()));
            }
            if (filter.minPrice() != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("minPrice"), filter.minPrice()));
            }
            if (filter.maxPrice() != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("minPrice"), filter.maxPrice()));
            }
            if (Boolean.TRUE.equals(filter.inStock())) {
                Subquery<Integer> sub = query.subquery(Integer.class);
                Root<ProductVariant> variant = sub.from(ProductVariant.class);
                sub.select(cb.literal(1))
                        .where(
                                cb.equal(variant.get("product"), root),
                                cb.isTrue(variant.get("active")),
                                cb.greaterThan(variant.get("stock"), 0));
                predicates.add(cb.exists(sub));
            }
            if (filter.query() != null && !filter.query().isBlank()) {
                for (String token : filter.query().trim().toLowerCase(Locale.ROOT).split("\\s+")) {
                    String pattern = "%" + escape(token) + "%";
                    predicates.add(cb.or(
                            cb.like(cb.lower(root.get("name")), pattern, '\\'),
                            cb.like(cb.lower(root.get("description")), pattern, '\\')));
                }
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    private static String escape(String token) {
        return token.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }
}
