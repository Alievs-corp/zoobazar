package az.zoobazar.user;

import java.math.BigDecimal;
import java.util.UUID;

public record AddressResponse(
        UUID id,
        String label,
        String city,
        String district,
        String street,
        String building,
        String apartment,
        BigDecimal lat,
        BigDecimal lng,
        boolean defaultAddress) {

    public static AddressResponse from(Address a) {
        return new AddressResponse(
                a.getId(),
                a.getLabel(),
                a.getCity(),
                a.getDistrict(),
                a.getStreet(),
                a.getBuilding(),
                a.getApartment(),
                a.getLat(),
                a.getLng(),
                a.isDefaultAddress());
    }
}
