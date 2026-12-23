package az.zoobazar.auth;

import az.zoobazar.auth.AuthDtos.AuthResponse;
import az.zoobazar.common.ApiException;
import az.zoobazar.security.IssuedToken;
import az.zoobazar.security.JwtService;
import az.zoobazar.security.TokenBlacklist;
import az.zoobazar.security.TokenClaims;
import az.zoobazar.security.TokenType;
import az.zoobazar.user.User;
import az.zoobazar.user.UserResponse;
import az.zoobazar.user.UserService;
import az.zoobazar.user.UserStatus;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    private final OtpService otp;
    private final UserService users;
    private final JwtService jwt;
    private final TokenBlacklist blacklist;

    public AuthService(OtpService otp, UserService users, JwtService jwt, TokenBlacklist blacklist) {
        this.otp = otp;
        this.users = users;
        this.jwt = jwt;
        this.blacklist = blacklist;
    }

    public void requestOtp(String phone) {
        otp.request(PhoneNumbers.normalize(phone));
    }

    public AuthResponse verifyOtp(String phone, String code) {
        String normalized = PhoneNumbers.normalize(phone);
        otp.verify(normalized, code);
        User user = users.findOrCreateByPhone(normalized);
        return issue(user);
    }

    public AuthResponse refresh(String refreshToken) {
        TokenClaims claims = jwt.parse(refreshToken);
        if (claims.type() != TokenType.REFRESH || blacklist.isRevoked(claims.jti())) {
            throw ApiException.unauthorized("Invalid or expired token");
        }
        User user = users.get(claims.userId());
        blacklist.revoke(claims);
        return issue(user);
    }

    public void logout(String accessToken, String refreshToken) {
        revokeQuietly(accessToken, TokenType.ACCESS);
        if (refreshToken != null && !refreshToken.isBlank()) {
            revokeQuietly(refreshToken, TokenType.REFRESH);
        }
    }

    private void revokeQuietly(String token, TokenType expected) {
        if (token == null) {
            return;
        }
        try {
            TokenClaims claims = jwt.parse(token);
            if (claims.type() == expected) {
                blacklist.revoke(claims);
            }
        } catch (ApiException e) {
            return;
        }
    }

    private AuthResponse issue(User user) {
        if (user.getStatus() == UserStatus.BLOCKED) {
            throw ApiException.forbidden("Account is blocked");
        }
        IssuedToken access = jwt.issueAccess(user.getId(), user.getRole());
        IssuedToken refresh = jwt.issueRefresh(user.getId(), user.getRole());
        return new AuthResponse(
                access.token(), refresh.token(), "Bearer", jwt.accessTtl().toSeconds(), UserResponse.from(user));
    }
}
