package az.zoobazar.catalog;

import org.springframework.data.domain.Sort;

public enum ProductSort {
    NEWEST(Sort.by(Sort.Order.desc("createdAt"), Sort.Order.asc("id"))),
    PRICE_ASC(Sort.by(Sort.Order.asc("minPrice"), Sort.Order.asc("id"))),
    PRICE_DESC(Sort.by(Sort.Order.desc("minPrice"), Sort.Order.asc("id"))),
    RATING(Sort.by(Sort.Order.desc("rating"), Sort.Order.desc("ratingCount"), Sort.Order.asc("id"))),
    POPULAR(Sort.by(Sort.Order.desc("ratingCount"), Sort.Order.asc("id"))),
    NAME(Sort.by(Sort.Order.asc("name"), Sort.Order.asc("id")));

    private final Sort sort;

    ProductSort(Sort sort) {
        this.sort = sort;
    }

    public Sort sort() {
        return sort;
    }

    public static ProductSort parse(String value) {
        if (value == null || value.isBlank()) {
            return NEWEST;
        }
        try {
            return valueOf(value.trim().toUpperCase().replace('-', '_'));
        } catch (IllegalArgumentException e) {
            return NEWEST;
        }
    }
}
