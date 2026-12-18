package az.zoobazar.user;

import az.zoobazar.security.Role;
import java.util.UUID;

public record UserResponse(UUID id, String phone, String email, String name, Role role, UserStatus status, String locale) {

    public static UserResponse from(User user) {
        return new UserResponse(
                user.getId(),
                user.getPhone(),
                user.getEmail(),
                user.getName(),
                user.getRole(),
                user.getStatus(),
                user.getLocale());
    }
}
