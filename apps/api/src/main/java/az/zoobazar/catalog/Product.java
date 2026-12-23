package az.zoobazar.catalog;

import az.zoobazar.common.BaseEntity;
import az.zoobazar.common.JsonConverters;
import az.zoobazar.common.Money;
import az.zoobazar.vendor.Vendor;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "products")
public class Product extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "vendor_id", nullable = false)
    private Vendor vendor;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id", nullable = false)
    private Category category;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "brand_id")
    private Brand brand;

    @Column(nullable = false, length = 255)
    private String name;

    @Convert(converter = JsonConverters.StringMap.class)
    @Column(name = "name_i18n", columnDefinition = "text")
    private Map<String, String> nameTranslations = new LinkedHashMap<>();

    @Column(nullable = false, unique = true, length = 280)
    private String slug;

    @Column(length = 4000)
    private String description;

    @Convert(converter = JsonConverters.StringMap.class)
    @Column(name = "description_i18n", columnDefinition = "text")
    private Map<String, String> descriptionTranslations = new LinkedHashMap<>();

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ProductStatus status = ProductStatus.DRAFT;

    @Enumerated(EnumType.STRING)
    @Column(name = "pet_type", length = 20)
    private PetType petType;

    @Convert(converter = JsonConverters.StringList.class)
    @Column(columnDefinition = "text")
    private List<String> images = new ArrayList<>();

    @Convert(converter = JsonConverters.StringMap.class)
    @Column(columnDefinition = "text")
    private Map<String, String> attributes = new LinkedHashMap<>();

    @Column(nullable = false, precision = 3, scale = 2)
    private BigDecimal rating = new BigDecimal("0.00");

    @Column(name = "rating_count", nullable = false)
    private int ratingCount;

    @Column(name = "min_price", nullable = false, precision = 12, scale = 2)
    private BigDecimal minPrice = Money.zero();

    @OneToMany(mappedBy = "product", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("price ASC, sku ASC")
    private List<ProductVariant> variants = new ArrayList<>();

    public void addVariant(ProductVariant variant) {
        variant.setProduct(this);
        variants.add(variant);
        recalculateMinPrice();
    }

    public void removeVariant(ProductVariant variant) {
        variants.remove(variant);
        recalculateMinPrice();
    }

    public Optional<ProductVariant> defaultVariant() {
        return variants.stream()
                .filter(ProductVariant::isActive)
                .min(Comparator.comparing(ProductVariant::getPrice).thenComparing(ProductVariant::getSku));
    }

    public void recalculateMinPrice() {
        minPrice = variants.stream()
                .filter(ProductVariant::isActive)
                .map(ProductVariant::getPrice)
                .min(BigDecimal::compareTo)
                .map(Money::of)
                .orElse(Money.zero());
    }
}
