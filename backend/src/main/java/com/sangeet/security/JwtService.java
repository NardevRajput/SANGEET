package com.sangeet.security;
import io.jsonwebtoken.*; import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value; import org.springframework.stereotype.Service;
import javax.crypto.SecretKey; import java.nio.charset.StandardCharsets; import java.time.Duration; import java.util.*;

@Service
public class JwtService {
  public record Principal(long userId, long tokenVersion) {}

  private final SecretKey key; private final Duration ttl;
  public JwtService(@Value("${sangeet.jwt.secret}") String secret, @Value("${sangeet.jwt.expiration-minutes}") long minutes) {
    byte[] b = secret.getBytes(StandardCharsets.UTF_8);
    if (b.length < 32) throw new IllegalStateException("JWT_SECRET must be at least 32 characters.");
    if (minutes <= 0) throw new IllegalStateException("JWT_EXPIRATION_MINUTES must be greater than zero.");
    key = Keys.hmacShaKeyFor(b); ttl = Duration.ofMinutes(minutes);
  }
  public String issue(long userId, long tokenVersion) {
    Date now = new Date();
    return Jwts.builder()
        .subject(Long.toString(userId))
        .claim("ver", tokenVersion)
        .issuedAt(now)
        .expiration(new Date(now.getTime() + ttl.toMillis()))
        .signWith(key)
        .compact();
  }

  public Optional<Principal> parse(String token) {
    try {
      Claims claims = Jwts.parser().verifyWith(key).build()
          .parseSignedClaims(token).getPayload();
      long userId = Long.parseLong(claims.getSubject());
      Object versionValue = claims.get("ver");
      long version = versionValue instanceof Number number
          ? number.longValue() : 0L;
      return Optional.of(new Principal(userId, version));
    } catch (JwtException | IllegalArgumentException e) {
      return Optional.empty();
    }
  }
  public Duration ttl() { return ttl; }
}
