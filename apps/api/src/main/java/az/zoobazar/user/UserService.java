package az.zoobazar.user;

import az.zoobazar.common.ApiException;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository users;
    private final AddressRepository addresses;

    public UserService(UserRepository users, AddressRepository addresses) {
        this.users = users;
        this.addresses = addresses;
    }

    @Transactional
    public User findOrCreateByPhone(String phone) {
        return users.findByPhone(phone).orElseGet(() -> {
            User user = new User();
            user.setPhone(phone);
            return users.save(user);
        });
    }

    @Transactional(readOnly = true)
    public User get(UUID id) {
        return users.findById(id).orElseThrow(() -> ApiException.notFound("User not found"));
    }

    @Transactional
    public User updateProfile(UUID id, UpdateProfileRequest request) {
        User user = get(id);
        if (request.name() != null) {
            user.setName(request.name().trim());
        }
        if (request.email() != null) {
            user.setEmail(request.email().trim());
        }
        if (request.locale() != null) {
            user.setLocale(request.locale());
        }
        return user;
    }

    @Transactional(readOnly = true)
    public List<Address> listAddresses(UUID userId) {
        return addresses.findByUserIdOrderByDefaultAddressDescCreatedAtDesc(userId);
    }

    @Transactional
    public Address addAddress(UUID userId, AddressRequest request) {
        User user = get(userId);
        Address address = new Address();
        address.setUser(user);
        address.setLabel(request.label());
        address.setCity(request.city());
        address.setDistrict(request.district());
        address.setStreet(request.street());
        address.setBuilding(request.building());
        address.setApartment(request.apartment());
        address.setLat(request.lat());
        address.setLng(request.lng());
        boolean first = addresses.findByUserIdOrderByDefaultAddressDescCreatedAtDesc(userId).isEmpty();
        address.setDefaultAddress(request.defaultAddress() || first);
        if (address.isDefaultAddress()) {
            addresses.findByUserIdOrderByDefaultAddressDescCreatedAtDesc(userId).forEach(a -> a.setDefaultAddress(false));
        }
        return addresses.save(address);
    }
}
