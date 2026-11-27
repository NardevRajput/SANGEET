package com.sangeet.auth;

import jakarta.validation.constraints.*;

import java.time.Instant;

public final class AuthDtos {

    private AuthDtos() {
    }

    public record RegisterRequest(
            @NotBlank(message = "Enter a display name.") @Size(max = 80) String displayName,

            @NotBlank(message = "Enter your email.") @Email(message = "Enter a valid email address.") @Size(max = 255) String email,

            @NotBlank @Size(min = 8, max = 72, message = "Password must be 8-72 characters.") String password) {
    }

    public record LoginRequest(
            @NotBlank(message = "Enter your email.") String email,

            @NotBlank(message = "Enter your password.") String password) {
    }

    public record UserDto(
            Long id,
            String email,
            String displayName,
            String profileImageUrl,
            Instant createdAt) {
    }
}