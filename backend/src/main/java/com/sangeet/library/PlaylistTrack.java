package com.sangeet.library;
import jakarta.persistence.*; import java.time.Instant;
@Entity @Table(name = "playlist_tracks")
public class PlaylistTrack {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
  @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "playlist_id") private Playlist playlist;
  @Column(name = "sort_order", nullable = false) private int sortOrder;
  @Embedded private TrackData track;
  @Column(name = "added_at", nullable = false) private Instant addedAt = Instant.now();
  protected PlaylistTrack() {}
  public PlaylistTrack(Playlist p, int order, TrackData t) { playlist = p; sortOrder = order; track = t; }
  public TrackData getTrack() { return track; } public int getSortOrder() { return sortOrder; }
}
