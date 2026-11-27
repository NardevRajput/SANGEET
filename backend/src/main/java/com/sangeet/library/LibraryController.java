package com.sangeet.library;
import com.sangeet.library.LibraryService.PlaylistDto; import com.sangeet.music.SongDto;
import jakarta.validation.Valid; import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus; import org.springframework.security.core.annotation.AuthenticationPrincipal; import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController @RequestMapping("/api")
public class LibraryController {
  public record NameRequest(@NotBlank(message = "Enter a playlist name.") @Size(max = 100) String name) {}
  private final LibraryService lib; public LibraryController(LibraryService l) { lib = l; }

  @GetMapping("/favorites") List<SongDto> favorites(@AuthenticationPrincipal Long u) { return lib.favorites(u); }
  @PostMapping("/favorites") @ResponseStatus(HttpStatus.CREATED) SongDto addFav(@AuthenticationPrincipal Long u, @Valid @RequestBody SongDto s) { return lib.addFavorite(u, s); }
  @DeleteMapping("/favorites/{provider}/{trackId}") @ResponseStatus(HttpStatus.NO_CONTENT) void delFav(@AuthenticationPrincipal Long u, @PathVariable String provider, @PathVariable String trackId) { lib.removeFavorite(u, provider, trackId); }

  @GetMapping("/playlists") List<PlaylistDto> playlists(@AuthenticationPrincipal Long u) { return lib.playlists(u); }
  @PostMapping("/playlists") @ResponseStatus(HttpStatus.CREATED) PlaylistDto create(@AuthenticationPrincipal Long u, @Valid @RequestBody NameRequest r) { return lib.createPlaylist(u, r.name()); }
  @PutMapping("/playlists/{id}") PlaylistDto rename(@AuthenticationPrincipal Long u, @PathVariable Long id, @Valid @RequestBody NameRequest r) { return lib.renamePlaylist(u, id, r.name()); }
  @DeleteMapping("/playlists/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) void delete(@AuthenticationPrincipal Long u, @PathVariable Long id) { lib.deletePlaylist(u, id); }
  @PostMapping("/playlists/{id}/tracks") @ResponseStatus(HttpStatus.CREATED) PlaylistDto addTrack(@AuthenticationPrincipal Long u, @PathVariable Long id, @Valid @RequestBody SongDto s) { return lib.addTrack(u, id, s); }
  @DeleteMapping("/playlists/{id}/tracks/{provider}/{trackId}") PlaylistDto removeTrack(@AuthenticationPrincipal Long u, @PathVariable Long id, @PathVariable String provider, @PathVariable String trackId) { return lib.removeTrack(u, id, provider, trackId); }

  @GetMapping("/history") List<SongDto> history(@AuthenticationPrincipal Long u) { return lib.history(u); }
  @PostMapping("/history") @ResponseStatus(HttpStatus.NO_CONTENT) void record(@AuthenticationPrincipal Long u, @Valid @RequestBody SongDto s) { lib.recordPlay(u, s); }
}
