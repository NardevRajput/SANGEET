package com.sangeet.library;

import com.sangeet.music.SongDto;
import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

@Embeddable
public class TrackData {

    @Column(nullable = false, length = 30)
    private String provider;

    @Column(name = "track_id", nullable = false, length = 64)
    private String trackId;

    @Column(nullable = false, length = 300)
    private String title;

    @Column(length = 300)
    private String artist;

    @Column(length = 300)
    private String album;

    @Column(name = "artwork_url", length = 500)
    private String artworkUrl;

    @Column(name = "duration_ms", nullable = false)
    private long durationMs;

    @Column(name = "audio_src", length = 1000)
    private String audioSrc;

    @Column(name = "preview_url", length = 500)
    private String previewUrl;

    @Column(name = "external_url", length = 500)
    private String externalUrl;

    @Column(name = "artist_id", length = 64)
    private String artistId;

    @Column(name = "album_id", length = 64)
    private String albumId;

    protected TrackData() {
    }

    public static TrackData from(SongDto song) {
        TrackData track = new TrackData();
        track.provider = song.provider();
        track.trackId = song.id();
        track.title = song.title();
        track.artist = song.artist();
        track.album = song.album();
        track.artworkUrl = song.artworkUrl();
        track.durationMs = song.durationMs();
        track.audioSrc = song.audioSrc();
        track.previewUrl = song.previewUrl();
        track.externalUrl = song.externalUrl();
        track.artistId = song.artistId();
        track.albumId = song.albumId();
        return track;
    }

    public SongDto toDto() {
        return new SongDto(
                trackId,
                provider,
                title,
                artist,
                album,
                artworkUrl,
                durationMs,
                audioSrc,
                previewUrl,
                externalUrl,
                artistId,
                albumId
        );
    }

    public String getProvider() {
        return provider;
    }

    public String getTrackId() {
        return trackId;
    }
}
