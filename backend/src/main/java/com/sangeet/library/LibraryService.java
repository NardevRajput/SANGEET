package com.sangeet.library;
import com.sangeet.common.ApiException; import com.sangeet.music.SongDto;
import org.springframework.stereotype.Service; import org.springframework.transaction.annotation.Transactional;
import java.util.List;

/** Every method takes the authenticated userId and scopes all queries by it, so users can never touch each other's rows. */
@Service @Transactional
public class LibraryService {
  public record PlaylistDto(String id, String name, List<SongDto> songs) {}
  private static final int MAX_PLAYLISTS = 100, MAX_TRACKS = 500, MAX_HISTORY = 100, HISTORY_RETURNED = 30;
  private final FavoriteRepository favs; private final PlaylistRepository lists; private final HistoryRepository hist;
  public LibraryService(FavoriteRepository f, PlaylistRepository p, HistoryRepository h) { favs = f; lists = p; hist = h; }

  @Transactional(readOnly = true) public List<SongDto> favorites(Long uid) { return favs.findByUserIdOrderByIdDesc(uid).stream().map(f -> f.getTrack().toDto()).toList(); }
  public SongDto addFavorite(Long uid, SongDto s) {
    if (!favs.existsByUserIdAndTrackProviderAndTrackTrackId(uid, s.provider(), s.id())) favs.save(new Favorite(uid, TrackData.from(s)));
    return s;
  }
  public void removeFavorite(Long uid, String provider, String trackId) { favs.deleteByUserIdAndTrackProviderAndTrackTrackId(uid, provider, trackId); }

  private static PlaylistDto dto(Playlist p) { return new PlaylistDto(String.valueOf(p.getId()), p.getName(), p.getTracks().stream().map(t -> t.getTrack().toDto()).toList()); }
  private Playlist own(Long uid, Long id) { return lists.findByIdAndUserId(id, uid).orElseThrow(() -> new ApiException(404, "Playlist not found.")); }
  @Transactional(readOnly = true) public List<PlaylistDto> playlists(Long uid) { return lists.findByUserIdOrderByIdDesc(uid).stream().map(LibraryService::dto).toList(); }
  public PlaylistDto createPlaylist(Long uid, String name) {
    if (lists.countByUserId(uid) >= MAX_PLAYLISTS) throw new ApiException(400, "Playlist limit reached.");
    return dto(lists.save(new Playlist(uid, name.trim())));
  }
  public PlaylistDto renamePlaylist(Long uid, Long id, String name) { Playlist p = own(uid, id); p.setName(name.trim()); p.touch(); return dto(p); }
  public void deletePlaylist(Long uid, Long id) { lists.delete(own(uid, id)); }
  public PlaylistDto addTrack(Long uid, Long id, SongDto s) {
    Playlist p = own(uid, id);
    if (p.getTracks().size() >= MAX_TRACKS) throw new ApiException(400, "Playlist is full.");
    if (p.getTracks().stream().noneMatch(t -> t.getTrack().getProvider().equals(s.provider()) && t.getTrack().getTrackId().equals(s.id()))) {
      int next = p.getTracks().stream().mapToInt(PlaylistTrack::getSortOrder).max().orElse(-1) + 1;
      p.getTracks().add(new PlaylistTrack(p, next, TrackData.from(s))); p.touch();
    }
    return dto(p);
  }
  public PlaylistDto removeTrack(Long uid, Long id, String provider, String trackId) {
    Playlist p = own(uid, id);
    if (p.getTracks().removeIf(t -> t.getTrack().getProvider().equals(provider) && t.getTrack().getTrackId().equals(trackId))) p.touch();
    return dto(p);
  }

  @Transactional(readOnly = true) public List<SongDto> history(Long uid) {
    return hist.findByUserIdOrderByPlayedAtDescIdDesc(uid).stream().limit(HISTORY_RETURNED).map(h -> h.getTrack().toDto()).toList();
  }
  public void recordPlay(Long uid, SongDto s) {
    hist.findByUserIdAndTrackProviderAndTrackTrackId(uid, s.provider(), s.id()).ifPresentOrElse(RecentlyPlayed::touch, () -> hist.save(new RecentlyPlayed(uid, TrackData.from(s))));
    List<RecentlyPlayed> all = hist.findByUserIdOrderByPlayedAtDescIdDesc(uid);
    if (all.size() > MAX_HISTORY) hist.deleteAll(all.subList(MAX_HISTORY, all.size()));
  }
}
