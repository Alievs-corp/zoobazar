package az.zoobazar.auth;

import az.zoobazar.auth.AuthDtos.AuthResponse;
import az.zoobazar.auth.AuthDtos.LogoutRequest;
import az.zoobazar.auth.AuthDtos.OtpRequest;
import az.zoobazar.auth.AuthDtos.OtpVerifyRequest;
import az.zoobazar.auth.AuthDtos.RefreshRequest;
import az.zoobazar.common.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private final AuthService auth;

    public AuthController(AuthService auth) {
        this.auth = auth;
    }

    @PostMapping("/otp/request")
    public ApiResponse<Void> requestOtp(@Valid @RequestBody OtpRequest request) {
        auth.requestOtp(request.phone());
        return ApiResponse.ok("Code sent", null);
    }

    @PostMapping("/otp/verify")
    public ApiResponse<AuthResponse> verifyOtp(@Valid @RequestBody OtpVerifyRequest request) {
        return ApiResponse.ok(auth.verifyOtp(request.phone(), request.code()));
    }

    @PostMapping("/refresh")
    public ApiResponse<AuthResponse> refresh(@Valid @RequestBody RefreshRequest request) {
        return ApiResponse.ok(auth.refresh(request.refreshToken()));
    }

    @PostMapping("/logout")
    public ApiResponse<Void> logout(
            @RequestHeader("Authorization") String authorization, @RequestBody(required = false) LogoutRequest request) {
        String access = authorization.startsWith("Bearer ") ? authorization.substring(7).trim() : authorization;
        auth.logout(access, request == null ? null : request.refreshToken());
        return ApiResponse.ok("Logged out", null);
    }
}
