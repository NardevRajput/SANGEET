package com.sangeet.music;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.util.UriBuilder;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sangeet.common.ApiException;
import com.sangeet.music.Details.*;
import com.sangeet.music.Details.AlbumDetail;
import com.sangeet.music.Details.AlbumSummary;
import com.sangeet.music.Details.ArtistDetail;

@Component
public class AudiusMusicProvider implements MusicProvider {

    private final RestClient client;
    private final ObjectMapper mapper;

    private static final String STREAM_BASE_URL =
            "https://api.audius.co/v1";

    public AudiusMusicProvider(
            @Value("${sangeet.audius.base-url:https://api.audius.co/v1}")
            String baseUrl,

            @Value("${sangeet.audius.timeout-ms:10000}")
            long timeout,

            ObjectMapper mapper) {

        this.mapper = mapper;

        JdkClientHttpRequestFactory factory =
                new JdkClientHttpRequestFactory(
                        HttpClient.newBuilder()
                                .connectTimeout(Duration.ofMillis(timeout))
                                .build()
                );

        factory.setReadTimeout(Duration.ofMillis(timeout));

        this.client = RestClient.builder()
                .baseUrl(baseUrl)
                .requestFactory(factory)
                .build();
    }

    @Override
    public String name() {
        return "audius";
    }

    /*
     * Common Audius GET request handler.
     */
    private JsonNode get(String path, Map<String, Object> params) {

        try {
            String body = client.get()
                    .uri(uriBuilder -> {

                        UriBuilder builder = uriBuilder.path(path);

                        params.forEach((key, value) ->
                                builder.queryParam(
                                        key,
                                        "{" + key + "}"
                                )
                        );

                        return builder.build(params);
                    })
                    .retrieve()
                    .body(String.class);

            if (body == null || body.isBlank()) {
                throw new ApiException(
                        502,
                        "Audius returned an empty response."
                );
            }

            return mapper.readTree(body);

        } catch (RestClientResponseException e) {

            int status = e.getStatusCode().value();

            if (status == 404) {
                throw new ApiException(
                        404,
                        "The requested Audius item was not found."
                );
            }

            if (status == 429 || status == 403) {
                throw new ApiException(
                        429,
                        "Audius rate limit reached. Please try again shortly."
                );
            }

            throw new ApiException(
                    502,
                    "Audius returned an API error."
            );

        } catch (RestClientException e) {

            throw new ApiException(
                    502,
                    "Audius is unavailable or the request timed out."
            );

        } catch (ApiException e) {

            throw e;

        } catch (Exception e) {

            throw new ApiException(
                    502,
                    "Audius returned an unreadable response."
            );
        }
    }

    /*
     * Extract response data.
     */
    private JsonNode data(JsonNode response) {

        if (response == null) {
            return mapper.createObjectNode();
        }

        JsonNode result = response.path("data");

        return result.isMissingNode() || result.isNull()
                ? mapper.createObjectNode()
                : result;
    }

    /*
     * Safely extract text fields.
     */
    private String text(JsonNode node, String field) {

        JsonNode value = node.path(field);

        return value.isMissingNode() || value.isNull()
                ? ""
                : value.asText("");
    }

    /*
     * Artwork fallback.
     */
    private String artwork(JsonNode node) {

        JsonNode art = node.path("artwork");

        String url = text(art, "480x480");

        if (url.isBlank()) {
            url = text(art, "1000x1000");
        }

        if (url.isBlank()) {
            url = text(art, "150x150");
        }

        return url;
    }

    /*
     * Full Audius audio stream URL.
     */
    private String streamUrl(String id) {

        return STREAM_BASE_URL
                + "/tracks/"
                + id
                + "/stream";
    }

    /*
     * Convert Audius track JSON into SongDto.
     */
    private SongDto toSong(JsonNode track) {

        String id = text(track, "id");

        if (id.isBlank() || id.length() > 64) {
            return null;
        }

        String title = text(track, "title");

        if (title.isBlank()) {
            title = "Unknown title";
        }

        JsonNode user = track.path("user");

        String artist = text(user, "name");

        if (artist.isBlank()) {
            artist = "Unknown artist";
        }

        String artistId = text(user, "id");

        long durationMs =
                track.path("duration").asLong(0) * 1000L;

        String audioSrc = streamUrl(id);

        String externalUrl = text(track, "permalink");

        String artworkUrl = artwork(track);

        return new SongDto(
                id,
                "audius",
                title,
                artist,
                "",
                artworkUrl,
                durationMs,
                audioSrc,
                "",
                externalUrl,
                artistId,
                ""
        );
    }

    /*
     * Convert track array and remove duplicate track IDs.
     *
     * LinkedHashMap preserves the original Audius result order.
     */
    private List<SongDto> songs(JsonNode tracks) {

        Map<String, SongDto> uniqueSongs = new LinkedHashMap<>();

        if (tracks == null || !tracks.isArray()) {
            return new ArrayList<>();
        }

        for (JsonNode track : tracks) {

            if (!track.path("is_streamable").asBoolean(false)) {
                continue;
            }

            SongDto song = toSong(track);

            if (song == null) {
                continue;
            }

            uniqueSongs.putIfAbsent(
                    song.id(),
                    song
            );
        }

        return new ArrayList<>(uniqueSongs.values());
    }

    /*
     * Search tracks.
     */
    @Override
    public List<SongDto> search(String query, int limit) {

        if (query == null || query.isBlank()) {
            return Collections.emptyList();
        }

        int safeLimit = Math.max(
                1,
                Math.min(limit, 50)
        );

        JsonNode response = get(
                "/tracks/search",
                Map.of(
                        "query", query.trim(),
                        "limit", safeLimit,
                        "sort_method", "popular"
                )
        );

        return songs(data(response));
    }

    /*
     * Retrieve Audius trending tracks. This is a dedicated chart endpoint,
     * not a generic text search for the word "trending".
     */
    @Override
    public List<SongDto> trending(int limit) {
        int safeLimit = Math.max(1, Math.min(limit, 50));
        JsonNode response = get(
                "/tracks/trending",
                Map.of("limit", safeLimit)
        );
        return songs(data(response));
    }

    /*
     * Retrieve one track.
     */
    @Override
    public Optional<SongDto> track(String id) {

        if (id == null || id.isBlank()) {
            return Optional.empty();
        }

        JsonNode response = get(
                "/tracks/{track_id}",
                Map.of("track_id", id)
        );

        JsonNode track = data(response);

        if (track.isEmpty()
                || !track.path("is_streamable").asBoolean(false)) {

            return Optional.empty();
        }

        return Optional.ofNullable(toSong(track));
    }

    /*
     * Retrieve playlist details and tracks.
     *
     * Audius playlists are used as the closest equivalent
     * to an iTunes collection.
     */
    @Override
    public AlbumDetail album(String id) {

        JsonNode response = get(
                "/playlists/{playlist_id}",
                Map.of("playlist_id", id)
        );

        JsonNode playlist = data(response);

        if (playlist.isEmpty()) {
            throw new ApiException(
                    404,
                    "Audius playlist not found."
            );
        }

        JsonNode tracksResponse = get(
                "/playlists/{playlist_id}/tracks",
                Map.of(
                        "playlist_id", id,
                        "limit", 100
                )
        );

        List<SongDto> playlistSongs =
                songs(data(tracksResponse));

        String title = text(playlist, "playlist_name");

        if (title.isBlank()) {
            title = text(playlist, "name");
        }

        String artist = text(
                playlist.path("user"),
                "name"
        );

        String artistId = text(
                playlist.path("user"),
                "id"
        );

        return new AlbumDetail(
                id,
                title,
                artist,
                artistId,
                artwork(playlist),
                playlistSongs
        );
    }

    /*
     * Retrieve artist details, tracks and available albums.
     */
    @Override
    public ArtistDetail artist(String id) {

        JsonNode userResponse = get(
                "/users/{user_id}",
                Map.of("user_id", id)
        );

        JsonNode user = data(userResponse);

        if (user.isEmpty()) {
            throw new ApiException(
                    404,
                    "Audius artist not found."
            );
        }

        JsonNode tracksResponse = get(
                "/users/{user_id}/tracks",
                Map.of(
                        "user_id", id,
                        "limit", 25
                )
        );

        List<SongDto> artistSongs =
                songs(data(tracksResponse));

        List<AlbumSummary> albums = new ArrayList<>();

        try {

            JsonNode albumsResponse = get(
                    "/users/{user_id}/albums",
                    Map.of(
                            "user_id", id,
                            "limit", 20
                    )
            );

            JsonNode albumItems = data(albumsResponse);

            if (albumItems.isArray()) {

                Set<String> uniqueAlbumIds = new HashSet<>();

                for (JsonNode item : albumItems) {

                    String albumId = text(item, "playlist_id");

                    if (albumId.isBlank()) {
                        albumId = text(item, "id");
                    }

                    if (albumId.isBlank()
                            || !uniqueAlbumIds.add(albumId)) {
                        continue;
                    }

                    String albumName =
                            text(item, "playlist_name");

                    if (albumName.isBlank()) {
                        albumName = text(item, "name");
                    }

                    albums.add(
                            new AlbumSummary(
                                    albumId,
                                    albumName,
                                    artwork(item)
                            )
                    );
                }
            }

        } catch (ApiException ignored) {

            // Artist and track information can still be returned
            // when album information is unavailable.
        }

        String artistName = text(user, "name");

        if (artistName.isBlank()) {
            artistName = text(user, "handle");
        }

        return new ArtistDetail(
                id,
                artistName,
                artistSongs,
                albums
        );
    }
}
