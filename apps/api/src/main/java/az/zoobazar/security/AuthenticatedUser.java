package az.zoobazar.security;

import java.util.UUID;

public record AuthenticatedUser(UUID id, Role role) {
}
