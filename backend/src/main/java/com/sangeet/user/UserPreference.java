package com.sangeet.user;
import jakarta.persistence.*; import java.time.Instant;
@Entity @Table(name = "user_preferences")
public class UserPreference {
  @Id @Column(name = "user_id") private Long userId;
  @Column(name = "default_volume", nullable = false) private double defaultVolume = 0.8;
  @Column(name = "shuffle_default", nullable = false) private boolean shuffleDefault = false;
  @Column(name = "updated_at", nullable = false) private Instant updatedAt = Instant.now();
  protected UserPreference() {}
  public UserPreference(Long userId) { this.userId = userId; }
  public double getDefaultVolume() { return defaultVolume; } public boolean isShuffleDefault() { return shuffleDefault; }
  public void update(double v, boolean s) { defaultVolume = v; shuffleDefault = s; updatedAt = Instant.now(); }
}
