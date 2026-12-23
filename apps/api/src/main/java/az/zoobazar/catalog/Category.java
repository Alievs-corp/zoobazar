package az.zoobazar.catalog;

import az.zoobazar.common.BaseEntity;
import az.zoobazar.common.JsonConverters;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.util.LinkedHashMap;
import java.util.Map;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "categories")
public class Category extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "parent_id")
    private Category parent;

    @Column(nullable = false, length = 160)
    private String name;

    @Convert(converter = JsonConverters.StringMap.class)
    @Column(name = "name_i18n", columnDefinition = "text")
    private Map<String, String> nameTranslations = new LinkedHashMap<>();

    @Column(nullable = false, unique = true, length = 180)
    private String slug;

    @Column(name = "image_url", length = 500)
    private String imageUrl;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    @Enumerated(EnumType.STRING)
    @Column(name = "pet_type", length = 20)
    private PetType petType;

    @Column(nullable = false)
    private boolean active = true;
}
