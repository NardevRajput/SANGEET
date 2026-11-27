package com.sangeet.music;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record SongDto(

    @NotBlank
    @Size(max = 64)
    String id,

    @NotBlank
    @Pattern(regexp = "^[a-z0-9_-]{1,30}$")
    String provider,

    @NotBlank
    @Size(max = 300)
    String title,

    @Size(max = 300)
    String artist,

    @Size(max = 300)
    String album,

    @Size(max = 500)
    String artworkUrl,

    long durationMs,

    // Full-length audio source (Audius)
    @Size(max = 500)
    String audioSrc,

    // Short preview source (iTunes or other providers)
    @Size(max = 500)
    String previewUrl,

    @Size(max = 500)
    String externalUrl,

    @Size(max = 64)
    String artistId,

    @Size(max = 64)
    String albumId

) {

    // Backward compatibility with existing providers
    public SongDto(
        String id,
        String provider,
        String title,
        String artist,
        String album,
        String artworkUrl,
        long durationMs,
        String previewUrl,
        String externalUrl,
        String artistId,
        String albumId
    ) {
        this(
            id,
            provider,
            title,
            artist,
            album,
            artworkUrl,
            durationMs,
            "",
            previewUrl,
            externalUrl,
            artistId,
            albumId
        );
    }
}