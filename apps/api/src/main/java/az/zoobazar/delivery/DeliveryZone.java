package az.zoobazar.delivery;

import az.zoobazar.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "delivery_zones")
public class DeliveryZone extends BaseEntity {

    @Column(nullable = false, length = 120)
    private String name;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal fee;

    @Column(name = "free_threshold", precision = 12, scale = 2)
    private BigDecimal freeThreshold;

    @Column(name = "eta_days", nullable = false)
    private int etaDays = 2;

    @Column(nullable = false)
    private boolean active = true;
}
