package com.sangeet.auth;

import com.sangeet.auth.AuthDtos.*;
import com.sangeet.security.*;
import com.sangeet.user.User;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

  private final AuthService auth;
  private final JwtService jwt;
  private final boolean secure;
  private final String sameSite;

  public AuthController(
      AuthService auth,
      JwtService jwt,
      @Value("${sangeet.cookie.secure}") boolean secure,
      @Value("${sangeet.cookie.same-site}") String sameSite) {
    this.auth = auth;
    this.jwt = jwt;
    this.secure = secure;
    this.sameSite = sameSite;
  }

  private ResponseCookie cookie(
      String value,
      Duration age) {
    return ResponseCookie.from(AuthFilter.COOKIE, value)
        .httpOnly(true)
        .secure(secure)
        .sameSite(sameSite)
        .path("/")
        .maxAge(age)
        .build();
  }

  private ResponseEntity<UserDto> session(
      HttpStatus status,
      User user) {
    return ResponseEntity.status(status)
        .header(
            HttpHeaders.SET_COOKIE,
            cookie(jwt.issue(user.getId(), user.getTokenVersion()), jwt.ttl())
                .toString())
        .body(AuthService.dto(user));
  }

  @PostMapping("/register")
  public ResponseEntity<Void> registerWithoutEmailVerification() {
    throw new com.sangeet.common.ApiException(
        410, "Email verification is required. Use /api/auth/register/request-otp.");
  }

  @PostMapping("/login")
  public ResponseEntity<UserDto> login(
      @Valid @RequestBody LoginRequest request) {
    return session(
        HttpStatus.OK,
        auth.login(request));
  }

  @PostMapping("/logout")
  public ResponseEntity<Void> logout() {
    return ResponseEntity.noContent()
        .header(
            HttpHeaders.SET_COOKIE,
            cookie("", Duration.ZERO).toString())
        .build();
  }

  @GetMapping("/me")
  public UserDto me(
      @AuthenticationPrincipal Long userId) {
    return AuthService.dto(auth.get(userId));
  }

  @PutMapping("/profile")
  public UserDto updateProfile(
      @AuthenticationPrincipal Long userId,
      @Valid @RequestBody UpdateProfileRequest request) {
    User user = auth.updateDisplayName(
        userId,
        request.displayName());

    return AuthService.dto(user);
  }

  @PutMapping("/profile-picture")
  public UserDto updateProfilePicture(
      @AuthenticationPrincipal Long userId,
      @Valid @RequestBody UpdateProfilePictureRequest request) {
    User user = auth.updateProfileImage(
        userId,
        request.imageData());

    return AuthService.dto(user);
  }

  public record UpdateProfileRequest(
      @NotBlank(message = "Username cannot be empty.") @Size(max = 80, message = "Username must be 80 characters or fewer.") String displayName) {
  }

  public record UpdateProfilePictureRequest(
      @NotBlank(message = "Profile picture cannot be empty.") String imageData) {
  }
}