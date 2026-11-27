package com.sangeet.music;
import java.util.List;
public final class Details {
  private Details() {}
  public record AlbumSummary(String id, String name, String artworkUrl) {}
  public record AlbumDetail(String id, String name, String artist, String artistId, String artworkUrl, List<SongDto> songs) {}
  public record ArtistDetail(String id, String name, List<SongDto> songs, List<AlbumSummary> albums) {}
}
