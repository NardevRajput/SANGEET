package com.sangeet.music;

import java.net.http.HttpClient;
import java.text.Normalizer;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.time.Instant;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sangeet.common.ApiException;

@Service
public class JioSaavnTrendingService {

    private static final int RESULTS_PER_QUERY = 50;
    private static final int MAX_API_PAGE = 5;

    private final RestClient client;
    private final ObjectMapper mapper;
    private record CachedTrending(List<SongDto> songs, Instant cachedAt) {}
    private final Map<String, CachedTrending> cache = new ConcurrentHashMap<>();

    public JioSaavnTrendingService(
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

    // Backward-compatible method
    public List<SongDto> trending(int requestedLimit, String language) {
        return trending(requestedLimit, language, 0);
    }

    /*
     * Infinite scroll pagination:
     * page=0 -> first batch
     * page=1 -> second batch
     * page=2 -> third batch
     */
    public List<SongDto> trending(
            int requestedLimit,
            String language,
            int requestedPage) {

        int limit = Math.max(1, Math.min(requestedLimit, 50));
        int page = Math.max(0, requestedPage);

        // API supports pages only up to MAX_API_PAGE.
        if (page > MAX_API_PAGE) {
            return List.of();
        }

        String lang = language == null
                ? ""
                : language.trim().toLowerCase(Locale.ROOT);

        String cacheKey = lang + ":" + page + ":" + limit;
        CachedTrending cached = cache.get(cacheKey);
        if (cached != null && cached.cachedAt().isAfter(Instant.now().minusSeconds(180))) {
            return cached.songs();
        }

        List<String> queries = getSearchQueries(lang);
        List<CompletableFuture<JsonNode>> requests = queries.stream()
                .map(query -> CompletableFuture.supplyAsync(() -> {
                    try { return fetchSongs(query, page); }
                    catch (Exception ignored) { return null; }
                }))
                .toList();

        Map<String, RankedSong> uniqueSongs = new LinkedHashMap<>();

        try {
            for (CompletableFuture<JsonNode> request : requests) {
                JsonNode results = request.join();
                if (results == null || !results.isArray()) continue;

                for (JsonNode item : results) {

                    if (!matchesLanguage(item, lang)) {
                        continue;
                    }

                    String title = JioSaavnMusicProvider.text(
                            item, "name"
                    );

                    if (isUnwanted(title)) {
                        continue;
                    }

                    SongDto song = JioSaavnMusicProvider.mapSong(item);

                    if (song == null) {
                        continue;
                    }

                    if (song.audioSrc() == null
                            || song.audioSrc().isBlank()) {
                        continue;
                    }

                    String key = createDuplicateKey(song);

                    if (key.isBlank()) {
                        continue;
                    }

                    long playCount = Math.max(
                            0L,
                            item.path("playCount").asLong(0L)
                    );

                    RankedSong incoming = new RankedSong(
                            song,
                            playCount
                    );

                    uniqueSongs.merge(
                            key,
                            incoming,
                            this::selectBetterVersion
                    );
                }
            }

            List<RankedSong> rankedSongs =
                    new ArrayList<>(uniqueSongs.values());

            rankedSongs.sort(
                    Comparator
                            .comparingLong(RankedSong::playCount)
                            .reversed()
                            .thenComparing(
                                    Comparator.comparingLong(
                                            (RankedSong item) ->
                                                    item.song().durationMs()
                                    ).reversed()
                            )
            );

            List<SongDto> result = rankedSongs.stream()
                    .limit(limit)
                    .map(RankedSong::song)
                    .toList();
            if (cache.size() > 300) cache.clear();
            cache.put(cacheKey, new CachedTrending(result, Instant.now()));
            return result;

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
                    "Unable to connect to JioSaavn API."
            );

        } catch (Exception e) {

            throw new ApiException(
                    502,
                    "Could not process JioSaavn discovery results."
            );
        }
    }

    private List<String> getSearchQueries(String language) {
        if (language.isBlank()) {
            return List.of(
                    "trending hindi songs",
                    "trending english songs",
                    "latest bollywood songs",
                    "top english hits"
            );
        }
        return List.of(
                "trending " + language + " songs",
                "popular " + language + " songs",
                "latest " + language + " songs",
                "top " + language + " hits"
        );
    }

    private JsonNode fetchSongs(String query, int page) {

        String body = client.get()
                .uri(uri -> uri
                        .path("/api/search/songs")
                        .queryParam("query", query)
                        .queryParam("page", page)
                        .queryParam("limit", RESULTS_PER_QUERY)
                        .build())
                .retrieve()
                .body(String.class);

        try {

            JsonNode root = mapper.readTree(
                    body == null ? "{}" : body
            );

            if (!root.path("success").asBoolean(false)) {
                return null;
            }

            JsonNode results = root
                    .path("data")
                    .path("results");

            return results.isArray() ? results : null;

        } catch (Exception e) {
            return null;
        }
    }

    private boolean matchesLanguage(JsonNode item, String language) {

        if (language.isBlank()) {
            return true;
        }

        String itemLanguage = JioSaavnMusicProvider
                .text(item, "language")
                .trim()
                .toLowerCase(Locale.ROOT);

        return itemLanguage.isBlank() || itemLanguage.contains(language);
    }

    private String createDuplicateKey(SongDto song) {

        String title = normalize(song.title());
        String artist = normalize(song.artist());

        if (title.isBlank()) {
            return "";
        }

        if (artist.isBlank()
                || artist.equals("unknownartist")) {
            return title;
        }

        return title + "|" + artist;
    }

    private String normalize(String value) {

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

    private RankedSong selectBetterVersion(
            RankedSong existing,
            RankedSong incoming) {

        if (incoming.playCount() > existing.playCount()) {
            return incoming;
        }

        if (incoming.playCount() < existing.playCount()) {
            return existing;
        }

        if (incoming.song().durationMs()
                > existing.song().durationMs()) {
            return incoming;
        }

        return existing;
    }

    private boolean isUnwanted(String title) {

        if (title == null || title.isBlank()) {
            return true;
        }

        String normalized = title.toLowerCase(Locale.ROOT);

        String[] unwantedTerms = {
                "ringtone",
                "caller tune",
                "dj remix",
                "remix",
                "dance mix",
                "lofi",
                "lo-fi",
                "slowed",
                "reverb",
                "8d",
                "instrumental",
                "karaoke",
                "mashup",
                "jukebox",
                "nonstop",
                "non-stop",
                "teaser",
                "short version",
                "dialogue",
                "sound effect"
        };

        for (String term : unwantedTerms) {

            if (normalized.contains(term)) {
                return true;
            }
        }

        return false;
    }

    private record RankedSong(
            SongDto song,
            long playCount
    ) {
    }
}