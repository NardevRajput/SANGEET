package com.sangeet.library;
import org.springframework.data.jpa.repository.JpaRepository; import java.util.*;
interface FavoriteRepository extends JpaRepository<Favorite, Long> {
  List<Favorite> findByUserIdOrderByIdDesc(Long userId);
  boolean existsByUserIdAndTrackProviderAndTrackTrackId(Long userId, String provider, String trackId);
  void deleteByUserIdAndTrackProviderAndTrackTrackId(Long userId, String provider, String trackId);
}
interface PlaylistRepository extends JpaRepository<Playlist, Long> {
  List<Playlist> findByUserIdOrderByIdDesc(Long userId);
  Optional<Playlist> findByIdAndUserId(Long id, Long userId);
  long countByUserId(Long userId);
}
interface HistoryRepository extends JpaRepository<RecentlyPlayed, Long> {
  List<RecentlyPlayed> findByUserIdOrderByPlayedAtDescIdDesc(Long userId);
  Optional<RecentlyPlayed> findByUserIdAndTrackProviderAndTrackTrackId(Long userId, String provider, String trackId);
}
