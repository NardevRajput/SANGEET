package com.sangeet.music;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Service;

import com.sangeet.common.ApiException;
import com.sangeet.music.Details.*;
import com.sangeet.music.Details.AlbumDetail;
import com.sangeet.music.Details.ArtistDetail;

@Service
public class MusicService {

    private record Entry(List<SongDto> songs, Instant at) {}

    private final List<MusicProvider> providers;
    private final Map<String, Entry> cache = new ConcurrentHashMap<>();

    public MusicService(List<MusicProvider> providers) {
        this.providers = List.copyOf(providers);
    }

    private String providerName(MusicProvider provider) {
        String name = provider.name();
        return name == null || name.isBlank()
                ? provider.getClass().getName()
                : name;
    }

    public List<SongDto> search(String q, int limit) {
        String query = q == null ? "" : q.trim();

        if (query.isEmpty() || query.length() > 100) {
            throw new ApiException(400,
                    "Enter a search term (1-100 characters).");
        }

        int lim = Math.max(1, Math.min(limit, 50));
        String key = query.toLowerCase(Locale.ROOT) + "|" + lim;

        Entry hit = cache.get(key);

        if (hit != null &&
                hit.at().isAfter(Instant.now().minusSeconds(300))) {
            return hit.songs();
        }

        Map<String, SongDto> uniqueSongs = new LinkedHashMap<>();
        ApiException lastError = null;
        boolean providerSucceeded = false;

        for (MusicProvider provider : providers) {
            try {
                List<SongDto> results = provider.search(query, lim);

                if (results != null) {
                    for (SongDto song : results) {
                        if (song == null ||
                                song.id() == null ||
                                song.id().isBlank()) {
                            continue;
                        }

                        String uniqueKey =
                                providerName(provider).toLowerCase(Locale.ROOT)
                                        + ":" + song.id();

                        uniqueSongs.putIfAbsent(uniqueKey, song);
                    }
                }

                providerSucceeded = true;

            } catch (ApiException e) {
                lastError = e;
            }
        }

        if (!providerSucceeded && lastError != null) {
            throw lastError;
        }

        if (cache.size() > 500) {
            cache.clear();
        }

        List<SongDto> result = List.copyOf(uniqueSongs.values());
        cache.put(key, new Entry(result, Instant.now()));

        return result;
    }

    public List<SongDto> trending(int limit) {
        int lim = Math.max(1, Math.min(limit, 50));

        Map<String, SongDto> unique = new LinkedHashMap<>();
        ApiException lastError = null;
        boolean succeeded = false;

        for (MusicProvider provider : providers) {
            try {
                List<SongDto> results = provider.trending(lim);

                if (results != null) {
                    for (SongDto song : results) {
                        if (song == null ||
                                song.id() == null ||
                                song.id().isBlank()) {
                            continue;
                        }

                        String key =
                                providerName(provider).toLowerCase(Locale.ROOT)
                                        + ":" + song.id();

                        unique.putIfAbsent(key, song);
                    }
                }

                succeeded = true;

            } catch (ApiException e) {
                lastError = e;
            }
        }

        if (!succeeded && lastError != null) {
            throw lastError;
        }

        return List.copyOf(unique.values());
    }

    private MusicProvider getProvider(String name) {
        if (name == null || name.isBlank()) {
            throw new ApiException(400, "Provider is required.");
        }

        return providers.stream()
                .filter(p -> p.name() != null &&
                        p.name().equalsIgnoreCase(name))
                .findFirst()
                .orElseThrow(() ->
                        new ApiException(404, "Unknown music provider."));
    }

    private static String validateId(String id) {
        if (id == null || !id.matches("[a-zA-Z0-9_-]{1,64}")) {
            throw new ApiException(400, "Invalid id.");
        }

        return id;
    }

    public SongDto track(String providerName, String id) {
        String validId = validateId(id);

        return getProvider(providerName)
                .track(validId)
                .orElseThrow(() ->
                        new ApiException(404, "Track not found."));
    }

    public AlbumDetail album(String providerName, String id) {
        String validId = validateId(id);
        return getProvider(providerName).album(validId);
    }

    public ArtistDetail artist(String providerName, String id) {
        String validId = validateId(id);
        return getProvider(providerName).artist(validId);
    }
}