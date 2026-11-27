package com.sangeet.auth;

import com.sangeet.auth.AuthDtos.RegisterRequest;
import com.sangeet.auth.AuthDtos.UserDto;
import com.sangeet.common.ApiException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class EmailOtpController {
  private final EmailOtpService otp;
  public EmailOtpController(EmailOtpService otp) { this.otp = otp; }

  @PostMapping("/register/request-otp")
  public Message requestRegistration(@Valid @RequestBody RegisterRequest request) {
    otp.requestRegistration(request.displayName(), request.email(), request.password());
    return new Message("A verification code has been sent to your email address.");
  }

  @PostMapping("/register/verify-otp")
  public Message verifyRegistration(@Valid @RequestBody VerifyRequest request) {
    var user = otp.verifyRegistration(request.email(), request.code());
    return new Message("Email verified. Your account has been created. Please log in.");
  }

  @PostMapping("/password/forgot")
  public Message forgotPassword(@Valid @RequestBody EmailRequest request) {
    otp.requestPasswordReset(request.email());
    return new Message("If an account exists for this email, a password reset code has been sent.");
  }

  @PostMapping("/password/reset")
  public Message resetPassword(@Valid @RequestBody ResetRequest request) {
    otp.resetPassword(request.email(), request.code(), request.newPassword());
    return new Message("Password updated successfully. You can now log in.");
  }

  public record Message(String message) {}
  public record VerifyRequest(@NotBlank @Email String email,
      @NotBlank @Size(min=6, max=6) String code) {}
  public record EmailRequest(@NotBlank @Email String email) {}
  public record ResetRequest(@NotBlank @Email String email,
      @NotBlank @Size(min=6, max=6) String code,
      @NotBlank @Size(min=8, max=72) String newPassword) {}
}
