package az.zoobazar.stock;

import az.zoobazar.catalog.ProductStatus;
import az.zoobazar.catalog.ProductVariant;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Path;
import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.data.jpa.domain.Specification;

final class InventorySpecifications {

    private InventorySpecifications() {
    }

    static Specification<ProductVariant> matching(UUID vendorId, String query, StockLevel level) {
        return (root, criteria, cb) -> {
            Path<Object> product = root.get("product");
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.notEqual(product.get("status"), ProductStatus.ARCHIVED));
            if (vendorId != null) {
                predicates.add(cb.equal(product.get("vendor").get("id"), vendorId));
            }
            if (level != null) {
                Expression<Integer> stock = root.get("stock");
                Expression<Integer> threshold = root.get("lowStockThreshold");
                predicates.add(switch (level) {
                    case OUT -> cb.lessThanOrEqualTo(stock, 0);
                    case LOW -> cb.and(cb.greaterThan(stock, 0), cb.lessThanOrEqualTo(stock, threshold));
                    case OK -> cb.and(cb.greaterThan(stock, 0), cb.greaterThan(stock, threshold));
                });
            }
            if (query != null && !query.isBlank()) {
                for (String token : query.trim().toLowerCase(Locale.ROOT).split("\\s+")) {
                    String pattern = "%" + escape(token) + "%";
                    predicates.add(cb.or(
                            cb.like(cb.lower(product.get("name")), pattern, '\\'),
                            cb.like(cb.lower(root.get("sku")), pattern, '\\'),
                            cb.like(cb.lower(root.get("barcode")), pattern, '\\')));
                }
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    private static String escape(String token) {
        return token.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }
}
