package com.sangeet.auth;

import com.sangeet.auth.AuthDtos.*;
import com.sangeet.common.ApiException;
import com.sangeet.user.User;
import com.sangeet.user.UserRepository;

import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Base64;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

  private final UserRepository users;
  private final PasswordEncoder encoder;

  public AuthService(
      UserRepository users,
      PasswordEncoder encoder) {
    this.users = users;
    this.encoder = encoder;
  }

  static UserDto dto(User user) {
    String image = user.getProfileImageData() != null
        ? user.getProfileImageData()
        : user.getProfileImageUrl();

    return new UserDto(
        user.getId(),
        user.getEmail(),
        user.getDisplayName(),
        image,
        user.getCreatedAt());
  }

  @Transactional
  public User register(RegisterRequest request) {
    String email = request.email().trim().toLowerCase();
    String displayName = request.displayName().trim();

    if (displayName.isEmpty()) {
      throw new ApiException(
          400,
          "Username cannot be empty.");
    }

    if (users.existsByEmail(email)) {
      throw new ApiException(
          409,
          "An account with this email already exists.");
    }

    if (users.existsByDisplayNameIgnoreCase(displayName)) {
      throw new ApiException(
          409,
          "An account with this username already exists.");
    }

    User user = new User(
        email,
        displayName,
        encoder.encode(request.password()));

    return users.save(user);
  }

  @Transactional(readOnly = true)
  public User login(LoginRequest request) {
    String email = request.email().trim().toLowerCase();

    return users.findByEmail(email)
        .filter(user -> encoder.matches(
            request.password(),
            user.getPasswordHash()))
        .orElseThrow(() -> new ApiException(
            401,
            "Invalid email or password."));
  }

  @Transactional(readOnly = true)
  public User get(long id) {
    return users.findById(id)
        .orElseThrow(() -> new ApiException(
            401,
            "Please log in."));
  }

  @Transactional
  public User updateDisplayName(
      long userId,
      String displayName) {
    if (displayName == null || displayName.isBlank()) {
      throw new ApiException(
          400,
          "Username cannot be empty.");
    }

    String updatedName = displayName.trim();

    if (updatedName.length() > 80) {
      throw new ApiException(
          400,
          "Username must be 80 characters or fewer.");
    }

    if (users.existsByDisplayNameIgnoreCaseAndIdNot(
        updatedName,
        userId)) {
      throw new ApiException(
          409,
          "An account with this username already exists.");
    }

    User user = get(userId);
    user.setDisplayName(updatedName);

    return users.save(user);
  }

  @Transactional
  public User updateProfileImage(
      long userId,
      String imageData) {
    if (imageData == null || imageData.isBlank()) {
      throw new ApiException(
          400,
          "Profile picture cannot be empty.");
    }

    // Accept only data URLs with supported image MIME types and real file signatures.
    // The browser's file.type is not trusted because clients can forge request bodies.
    if (imageData.length() > 7_000_000) {
      throw new ApiException(413, "Profile picture must be 5 MB or less.");
    }

    int comma = imageData.indexOf(',');
    if (comma <= 0 || !imageData.substring(0, comma).endsWith(";base64")) {
      throw new ApiException(400, "Invalid profile picture format.");
    }

    String header = imageData.substring(0, comma).toLowerCase(java.util.Locale.ROOT);
    String mime = header.substring("data:".length(), header.length() - ";base64".length());
    if (!java.util.Set.of("image/png", "image/jpeg", "image/webp", "image/gif").contains(mime)) {
      throw new ApiException(400, "Only PNG, JPEG, WebP or GIF images are supported.");
    }

    final byte[] bytes;
    try {
      bytes = Base64.getDecoder().decode(imageData.substring(comma + 1));
    } catch (IllegalArgumentException ex) {
      throw new ApiException(400, "Profile picture contains invalid Base64 data.");
    }
    if (bytes.length == 0) {
      throw new ApiException(400, "Profile picture is empty.");
    }
    if (bytes.length > 5 * 1024 * 1024) {
      throw new ApiException(413, "Profile picture must be 5 MB or less.");
    }

    boolean png = bytes.length >= 8 && bytes[0] == (byte) 0x89 && bytes[1] == 0x50
        && bytes[2] == 0x4E && bytes[3] == 0x47 && bytes[4] == 0x0D
        && bytes[5] == 0x0A && bytes[6] == 0x1A && bytes[7] == 0x0A;
    boolean jpeg = bytes.length >= 3 && bytes[0] == (byte) 0xFF
        && bytes[1] == (byte) 0xD8 && bytes[2] == (byte) 0xFF;
    boolean gif = bytes.length >= 6 && new String(bytes, 0, 6, java.nio.charset.StandardCharsets.US_ASCII)
        .matches("GIF87a|GIF89a");
    boolean webp = bytes.length >= 12
        && new String(bytes, 0, 4, java.nio.charset.StandardCharsets.US_ASCII).equals("RIFF")
        && new String(bytes, 8, 4, java.nio.charset.StandardCharsets.US_ASCII).equals("WEBP");
    boolean signatureMatches = switch (mime) {
      case "image/png" -> png;
      case "image/jpeg" -> jpeg;
      case "image/gif" -> gif;
      case "image/webp" -> webp;
      default -> false;
    };
    if (!signatureMatches) {
      throw new ApiException(400, "Image content does not match its declared format.");
    }

    User user = get(userId);
    user.setProfileImageData(imageData);

    return users.save(user);
  }
}