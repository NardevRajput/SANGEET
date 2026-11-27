package com.sangeet.library;
import jakarta.persistence.*; import java.time.Instant;
@Entity @Table(name = "favorites")
public class Favorite {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
  @Column(name = "user_id", nullable = false) private Long userId;
  @Embedded private TrackData track;
  @Column(name = "created_at", nullable = false) private Instant createdAt = Instant.now();
  protected Favorite() {}
  public Favorite(Long userId, TrackData track) { this.userId = userId; this.track = track; }
  public TrackData getTrack() { return track; }
}
