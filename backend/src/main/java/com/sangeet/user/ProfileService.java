package com.sangeet.user;
import com.sangeet.common.ApiException;
import jakarta.validation.constraints.*;
import org.springframework.stereotype.Service; import org.springframework.transaction.annotation.Transactional;

/** Only displayName and preferences are writable. Email, id and credentials cannot be changed here; the request DTO has no such fields. */
@Service
public class ProfileService {
  public record Preferences(double defaultVolume, boolean shuffleDefault) {}
  public record ProfileDto(Long id, String email, String displayName, Preferences preferences) {}
  public record UpdateProfileRequest(@NotBlank(message = "Enter a display name.") @Size(max = 80, message = "Display name is too long.") String displayName,
      @NotNull @DecimalMin(value = "0.0", message = "Volume must be between 0 and 1.") @DecimalMax(value = "1.0", message = "Volume must be between 0 and 1.") Double defaultVolume,
      @NotNull Boolean shuffleDefault) {}
  private final UserRepository users; private final PreferenceRepository prefs;
  public ProfileService(UserRepository u, PreferenceRepository p) { users = u; prefs = p; }
  private User user(Long id) { return users.findById(id).orElseThrow(() -> new ApiException(401, "Please log in.")); }
  private static ProfileDto dto(User u, UserPreference p) {
    return new ProfileDto(u.getId(), u.getEmail(), u.getDisplayName(), p == null ? new Preferences(0.8, false) : new Preferences(p.getDefaultVolume(), p.isShuffleDefault()));
  }
  @Transactional(readOnly = true) public ProfileDto get(Long id) { return dto(user(id), prefs.findById(id).orElse(null)); }
  @Transactional public ProfileDto update(Long id, UpdateProfileRequest r) {
    User u = user(id);
    String displayName = r.displayName().trim();
    if (displayName.isEmpty()) {
      throw new ApiException(400, "Enter a display name.");
    }
    if (users.existsByDisplayNameIgnoreCaseAndIdNot(displayName, id)) {
      throw new ApiException(409, "An account with this username already exists.");
    }
    u.setDisplayName(displayName);
    UserPreference p = prefs.findById(id).orElseGet(() -> new UserPreference(id)); p.update(r.defaultVolume(), r.shuffleDefault());
    return dto(users.save(u), prefs.save(p));
  }
}
