package com.sangeet.user;
import com.sangeet.user.ProfileService.*; import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal; import org.springframework.web.bind.annotation.*;
@RestController @RequestMapping("/api/users")
public class UserController {
  private final ProfileService profile; public UserController(ProfileService p) { profile = p; }
  @GetMapping("/me") ProfileDto me(@AuthenticationPrincipal Long id) { return profile.get(id); }
  @PutMapping("/me") ProfileDto update(@AuthenticationPrincipal Long id, @Valid @RequestBody UpdateProfileRequest r) { return profile.update(id, r); }
}
