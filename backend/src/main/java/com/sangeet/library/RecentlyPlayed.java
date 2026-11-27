package com.sangeet.library;
import jakarta.persistence.*; import java.time.Instant;
@Entity @Table(name = "recently_played")
public class RecentlyPlayed {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
  @Column(name = "user_id", nullable = false) private Long userId;
  @Embedded private TrackData track;
  @Column(name = "played_at", nullable = false) private Instant playedAt = Instant.now();
  protected RecentlyPlayed() {}
  public RecentlyPlayed(Long userId, TrackData track) { this.userId = userId; this.track = track; }
  public TrackData getTrack() { return track; } public void touch() { playedAt = Instant.now(); }
}
