package az.zoobazar.user;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record AddressRequest(
        @Size(max = 60) String label,
        @NotBlank @Size(max = 100) String city,
        @Size(max = 100) String district,
        @NotBlank @Size(max = 255) String street,
        @Size(max = 50) String building,
        @Size(max = 50) String apartment,
        BigDecimal lat,
        BigDecimal lng,
        boolean defaultAddress) {
}
