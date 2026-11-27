package com.sangeet.library;
import jakarta.persistence.*; import java.time.Instant; import java.util.*;
@Entity @Table(name = "playlists")
public class Playlist {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
  @Column(name = "user_id", nullable = false) private Long userId;
  @Column(nullable = false) private String name;
  @Column(name = "created_at", nullable = false) private Instant createdAt = Instant.now();
  @Column(name = "updated_at", nullable = false) private Instant updatedAt = Instant.now();
  @OneToMany(mappedBy = "playlist", cascade = CascadeType.ALL, orphanRemoval = true) @OrderBy("sortOrder ASC") private List<PlaylistTrack> tracks = new ArrayList<>();
  protected Playlist() {}
  public Playlist(Long userId, String name) { this.userId = userId; this.name = name; }
  public Long getId() { return id; } public String getName() { return name; } public void setName(String n) { name = n; } public List<PlaylistTrack> getTracks() { return tracks; }
  public void touch() { updatedAt = Instant.now(); }
}
