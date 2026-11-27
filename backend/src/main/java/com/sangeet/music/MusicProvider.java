package com.sangeet.music;
import com.sangeet.music.Details.*; import java.util.*;
public interface MusicProvider {
  String name();
  /** All methods throw com.sangeet.common.ApiException when the provider is unreachable, slow, rate-limited or the item does not exist. Never invented data. */
  List<SongDto> search(String query, int limit);
  default List<SongDto> trending(int limit) { return search("trending", limit); }
  Optional<SongDto> track(String id);
  AlbumDetail album(String id);
  ArtistDetail artist(String id);
}
