package com.sangeet.music;

import java.net.http.HttpClient;
import java.text.Normalizer;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sangeet.common.ApiException;
import com.sangeet.music.Details.AlbumDetail;
import com.sangeet.music.Details.ArtistDetail;

@Component
public class JioSaavnMusicProvider implements MusicProvider {

    private final RestClient client;
    private final ObjectMapper mapper;

    public JioSaavnMusicProvider(
            @Value("${sangeet.jiosaavn.base-url:https://jiosaavn-api.jhimank49.workers.dev}") String baseUrl,
            @Value("${sangeet.jiosaavn.timeout-ms:20000}") long timeoutMs,
            ObjectMapper mapper) {

        this.mapper = mapper;

        HttpClient http = HttpClient.newBuilder()
                .connectTimeout(Duration.ofMillis(timeoutMs))
                .followRedirects(HttpClient.Redirect.NORMAL)
                .build();

        JdkClientHttpRequestFactory factory =
                new JdkClientHttpRequestFactory(http);

        factory.setReadTimeout(Duration.ofMillis(timeoutMs));

        this.client = RestClient.builder()
                .baseUrl(baseUrl)
                .requestFactory(factory)
                .defaultHeader("Accept", "application/json")
                .defaultHeader("User-Agent", "SANGEET-Music-App/1.0")
                .build();
    }

    @Override
    public String name() {
        return "jiosaavn";
    }

    @Override
    public List<SongDto> search(String query, int limit) {

        if (query == null || query.isBlank()) {
            return List.of();
        }

        int safeLimit = Math.max(1, Math.min(limit, 50));

        try {

            String body = client.get()
                    .uri(uri -> uri
                            .path("/api/search/songs")
                            .queryParam("query", query.trim())
                            .queryParam("page", 0)
                            .queryParam("limit", safeLimit)
                            .build())
                    .retrieve()
                    .body(String.class);

            JsonNode root = mapper.readTree(body == null ? "{}" : body);

            if (!root.path("success").asBoolean(false)) {
                throw new ApiException(
                        502,
                        "JioSaavn search request failed."
                );
            }

            JsonNode results = root.path("data").path("results");

            if (!results.isArray()) {
                throw new ApiException(
                        502,
                        "JioSaavn returned an unexpected search response."
                );
            }

            Map<String, SongDto> uniqueSongs = new LinkedHashMap<>();

            for (JsonNode item : results) {

                SongDto song = mapSong(item);

                if (song == null) {
                    continue;
                }

                String duplicateKey = createDuplicateKey(song);

                if (duplicateKey.isBlank()) {
                    continue;
                }

                uniqueSongs.merge(
                        duplicateKey,
                        song,
                        JioSaavnMusicProvider::selectBetterVersion
                );
            }

            return List.copyOf(uniqueSongs.values());

        } catch (ApiException e) {

            throw e;

        } catch (RestClientResponseException e) {

            throw new ApiException(
                    502,
                    "JioSaavn API returned HTTP "
                            + e.getStatusCode().value() + "."
            );

        } catch (RestClientException e) {

            throw new ApiException(
                    502,
                    "JioSaavn API is unavailable or timed out."
            );

        } catch (Exception e) {

            throw new ApiException(
                    502,
                    "Could not parse JioSaavn search response."
            );
        }
    }

    /**
     * Creates a normalized title + artist key.
     * This catches duplicate songs that have different JioSaavn IDs.
     */
    private static String createDuplicateKey(SongDto song) {

        String title = normalize(song.title());
        String artist = normalize(song.artist());

        if (title.isBlank() || artist.isBlank()) {
            return normalize(song.id());
        }

        return title + "|" + artist;
    }

    /**
     * Removes case, punctuation, accents and extra spaces.
     */
    private static String normalize(String value) {

        if (value == null || value.isBlank()) {
            return "";
        }

        String normalized = Normalizer.normalize(
                value,
                Normalizer.Form.NFD
        );

        return normalized
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("\\([^)]*\\)", " ")
                .replaceAll("\\[[^]]*\\]", " ")
                .replaceAll("[^a-z0-9]", "")
                .trim();
    }

    /**
     * If duplicate versions exist, select the better version.
     * Longer duration is preferred.
     */
    private static SongDto selectBetterVersion(
            SongDto existing,
            SongDto incoming) {

        if (incoming.durationMs() > existing.durationMs()) {
            return incoming;
        }

        if (incoming.durationMs() == existing.durationMs()) {

            if (existing.artworkUrl() == null
                    || existing.artworkUrl().isBlank()) {
                return incoming;
            }

            if (existing.audioSrc() == null
                    || existing.audioSrc().isBlank()) {
                return incoming;
            }
        }

        return existing;
    }

    @Override
    public List<SongDto> trending(int limit) {
        return List.of();
    }

    @Override
    public Optional<SongDto> track(String id) {
        return Optional.empty();
    }

    @Override
    public AlbumDetail album(String id) {
        if (id == null || id.isBlank() || id.length() > 100) {
            throw new ApiException(400, "Invalid JioSaavn album ID.");
        }

        try {
            String body = client.get()
                    .uri(uri -> uri.path("/api/albums")
                            .queryParam("id", id)
                            .build())
                    .retrieve()
                    .body(String.class);

            JsonNode root = mapper.readTree(body == null ? "{}" : body);
            JsonNode data = root.path("data");
            if (data.isMissingNode() || data.isNull()) data = root;
            if (data.has("album") && data.path("album").isObject()) {
                data = data.path("album");
            }

            JsonNode songsNode = data.path("songs");
            if (!songsNode.isArray()) songsNode = data.path("results");

            List<SongDto> songs = new ArrayList<>();
            if (songsNode.isArray()) {
                for (JsonNode item : songsNode) {
                    SongDto song = mapSong(item);
                    if (song != null) songs.add(song);
                }
            }

            String name = text(data, "name");
            if (name.isBlank()) name = text(data, "title");
            if (name.isBlank()) {
                throw new ApiException(404, "JioSaavn album was not found.");
            }

            JsonNode primary = data.path("artists").path("primary");
            String artist = text(data, "artist");
            String artistId = "";
            if (primary.isArray() && !primary.isEmpty()) {
                List<String> artistNames = new ArrayList<>();
                for (JsonNode entry : primary) {
                    String artistName = text(entry, "name");
                    if (!artistName.isBlank()) artistNames.add(artistName);
                }
                if (!artistNames.isEmpty()) artist = String.join(", ", artistNames);
                artistId = text(primary.get(0), "id");
            }
            if (artist.isBlank()) artist = text(data, "subtitle");

            String artwork = qualityUrl(data.path("image"), "500x500");
            if (artwork.isBlank()) artwork = qualityUrl(data.path("artwork"), "500x500");

            return new AlbumDetail(id, name,
                    artist.isBlank() ? "Unknown artist" : artist,
                    artistId, artwork, List.copyOf(songs));
        } catch (ApiException e) {
            throw e;
        } catch (RestClientResponseException e) {
            if (e.getStatusCode().value() == 404) {
                throw new ApiException(404, "JioSaavn album was not found.");
            }
            throw new ApiException(502, "JioSaavn album service returned an error.");
        } catch (RestClientException e) {
            throw new ApiException(502, "JioSaavn album service is unavailable.");
        } catch (Exception e) {
            throw new ApiException(502, "Could not process JioSaavn album details.");
        }
    }

    @Override
    public ArtistDetail artist(String id) {

        throw new ApiException(
                501,
                "JioSaavn artist details are not integrated yet."
        );
    }

    /**
     * Converts JioSaavn API song response into SANGEET SongDto.
     */
    static SongDto mapSong(JsonNode item) {

        String id = text(item, "id");
        String title = text(item, "name");

        if (id.isBlank() || title.isBlank()) {
            return null;
        }

        JsonNode primary = item
                .path("artists")
                .path("primary");

        List<String> names = new ArrayList<>();

        if (primary.isArray()) {

            for (JsonNode artist : primary) {

                String name = text(artist, "name");

                if (!name.isBlank() && !names.contains(name)) {
                    names.add(name);
                }
            }
        }

        String artist = String.join(", ", names);

        String artwork = qualityUrl(
                item.path("image"),
                "500x500"
        );

        String audio = bestAudio(
                item.path("downloadUrl")
        );

        if (audio.isBlank()) {
            return null;
        }

        long durationSeconds = item
                .path("duration")
                .asLong(0);

        long durationMs = Math.max(0, durationSeconds * 1000L);

        String album = text(
                item.path("album"),
                "name"
        );

        String artistId = primary.isArray() && !primary.isEmpty()
                ? text(primary.get(0), "id")
                : "";

        String albumId = text(
                item.path("album"),
                "id"
        );

        return new SongDto(
                id,
                "jiosaavn",
                title,
                artist.isBlank() ? "Unknown artist" : artist,
                album,
                artwork,
                durationMs,
                audio,
                "",
                text(item, "url"),
                artistId,
                albumId
        );
    }

    /**
     * Selects the highest available audio quality.
     */
    static String bestAudio(JsonNode links) {

        if (!links.isArray()) {
            return "";
        }

        String[] preference = {
                "320kbps",
                "160kbps",
                "96kbps",
                "48kbps",
                "12kbps"
        };

        for (String quality : preference) {

            for (JsonNode link : links) {

                if (quality.equalsIgnoreCase(
                        text(link, "quality"))) {

                    String url = text(link, "url");

                    if (!url.isBlank()) {
                        return url;
                    }
                }
            }
        }

        return "";
    }

    /**
     * Selects preferred artwork quality.
     */
    static String qualityUrl(
            JsonNode images,
            String preferred) {

        if (!images.isArray()) {
            return "";
        }

        for (JsonNode image : images) {

            if (preferred.equalsIgnoreCase(
                    text(image, "quality"))) {

                String url = text(image, "url");

                if (!url.isBlank()) {
                    return url;
                }
            }
        }

        return images.isEmpty()
                ? ""
                : text(images.get(images.size() - 1), "url");
    }

    static String text(JsonNode node, String field) {

        JsonNode value = node.path(field);

        return value.isMissingNode() || value.isNull()
                ? ""
                : value.asText("");
    }
}