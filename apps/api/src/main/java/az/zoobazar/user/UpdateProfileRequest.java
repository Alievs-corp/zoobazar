package az.zoobazar.user;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateProfileRequest(
        @Size(max = 120) String name,
        @Email @Size(max = 255) String email,
        @Pattern(regexp = "az|en|ru") String locale) {
}
