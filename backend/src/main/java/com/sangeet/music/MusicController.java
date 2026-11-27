package com.sangeet.music;
import com.sangeet.music.Details.*; import org.springframework.web.bind.annotation.*; import java.util.List;
@RestController @RequestMapping("/api/music")
public class MusicController {
  private final MusicService music; public MusicController(MusicService m) { music = m; }
  @GetMapping("/trending") List<SongDto> trending(@RequestParam(defaultValue = "30") int limit) { return music.trending(limit); }
  @GetMapping("/search") List<SongDto> search(@RequestParam String q, @RequestParam(defaultValue = "24") int limit) { return music.search(q, limit); }
  @GetMapping("/tracks/{provider}/{id}") SongDto track(@PathVariable String provider, @PathVariable String id) { return music.track(provider, id); }
  @GetMapping("/albums/{provider}/{id}") AlbumDetail album(@PathVariable String provider, @PathVariable String id) { return music.album(provider, id); }
  @GetMapping("/artists/{provider}/{id}") ArtistDetail artist(@PathVariable String provider, @PathVariable String id) { return music.artist(provider, id); }
}
