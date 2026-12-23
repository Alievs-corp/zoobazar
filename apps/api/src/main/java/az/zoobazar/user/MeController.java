package az.zoobazar.user;

import az.zoobazar.common.ApiResponse;
import az.zoobazar.security.CurrentUser;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/me")
public class MeController {

    private final UserService users;

    public MeController(UserService users) {
        this.users = users;
    }

    @GetMapping
    public ApiResponse<UserResponse> me() {
        return ApiResponse.ok(UserResponse.from(users.get(CurrentUser.id())));
    }

    @PatchMapping
    public ApiResponse<UserResponse> update(@Valid @RequestBody UpdateProfileRequest request) {
        return ApiResponse.ok(UserResponse.from(users.updateProfile(CurrentUser.id(), request)));
    }

    @GetMapping("/addresses")
    public ApiResponse<List<AddressResponse>> addresses() {
        return ApiResponse.ok(
                users.listAddresses(CurrentUser.id()).stream().map(AddressResponse::from).toList());
    }

    @PostMapping("/addresses")
    public ApiResponse<AddressResponse> addAddress(@Valid @RequestBody AddressRequest request) {
        return ApiResponse.ok(AddressResponse.from(users.addAddress(CurrentUser.id(), request)));
    }
}
