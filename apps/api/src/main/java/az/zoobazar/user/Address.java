package az.zoobazar.user;

import az.zoobazar.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "addresses")
public class Address extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(length = 60)
    private String label;

    @Column(nullable = false, length = 100)
    private String city;

    @Column(length = 100)
    private String district;

    @Column(nullable = false, length = 255)
    private String street;

    @Column(length = 50)
    private String building;

    @Column(length = 50)
    private String apartment;

    @Column(precision = 9, scale = 6)
    private BigDecimal lat;

    @Column(precision = 9, scale = 6)
    private BigDecimal lng;

    @Column(name = "is_default", nullable = false)
    private boolean defaultAddress;

    public String snapshot() {
        StringBuilder sb = new StringBuilder(city);
        for (String part : new String[] {district, street, building, apartment}) {
            if (part != null && !part.isBlank()) {
                sb.append(", ").append(part);
            }
        }
        return sb.toString();
    }
}
