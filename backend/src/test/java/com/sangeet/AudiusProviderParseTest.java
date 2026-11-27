
package com.sangeet;

import java.lang.reflect.Method;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import org.junit.jupiter.api.Test;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sangeet.music.AudiusMusicProvider;
import com.sangeet.music.SongDto;

class AudiusProviderParseTest {

    private final ObjectMapper mapper = new ObjectMapper();

    private final AudiusMusicProvider provider =
            new AudiusMusicProvider(
                    "http://localhost",
                    1000,
                    mapper
            );

    @Test
    void normalizesAndSkipsIncompleteTracks() throws Exception {

        String json = """
                {
                  "data": [
                    {
                      "id": "track-1",
                      "title": "Song",
                      "duration": 120,
                      "is_streamable": true,
                      "permalink": "https://audius.co/song",
                      "artwork": {
                        "480x480": "https://image/song-480.jpg"
                      },
                      "user": {
                        "id": "artist-1",
                        "name": "Artist"
                      }
                    },
                    {
                      "id": "",
                      "title": "Invalid",
                      "is_streamable": true
                    },
                    {
                      "id": "track-2",
                      "title": "Not Streamable",
                      "is_streamable": false
                    }
                  ]
                }
                """;

        JsonNode response = mapper.readTree(json);

        Method dataMethod =
                AudiusMusicProvider.class.getDeclaredMethod(
                        "data",
                        JsonNode.class
                );

        dataMethod.setAccessible(true);

        JsonNode data = (JsonNode) dataMethod.invoke(
                provider,
                response
        );

        Method songsMethod =
                AudiusMusicProvider.class.getDeclaredMethod(
                        "songs",
                        JsonNode.class
                );

        songsMethod.setAccessible(true);

        @SuppressWarnings("unchecked")
        List<SongDto> songs =
                (List<SongDto>) songsMethod.invoke(
                        provider,
                        data
                );

        assertEquals(1, songs.size());

        SongDto song = songs.get(0);

        assertEquals("track-1", song.id());
        assertEquals("audius", song.provider());
        assertEquals("Song", song.title());
        assertEquals("Artist", song.artist());
        assertEquals(120000L, song.durationMs());

        assertEquals(
                "https://image/song-480.jpg",
                song.artworkUrl()
        );

        // Audius full-length streaming URL
        assertEquals(
                "https://api.audius.co/v1/tracks/track-1/stream",
                song.audioSrc()
        );

        // Audius does not provide a separate preview URL here
        assertEquals("", song.previewUrl());

        assertEquals(
                "https://audius.co/song",
                song.externalUrl()
        );
    }

    @Test
    void removesDuplicateTrackIds() throws Exception {

        String json = """
                [
                  {
                    "id": "track-1",
                    "title": "Song",
                    "is_streamable": true,
                    "user": {"name": "Artist"}
                  },
                  {
                    "id": "track-1",
                    "title": "Duplicate",
                    "is_streamable": true,
                    "user": {"name": "Artist"}
                  }
                ]
                """;

        JsonNode tracks = mapper.readTree(json);

        Method songsMethod =
                AudiusMusicProvider.class.getDeclaredMethod(
                        "songs",
                        JsonNode.class
                );

        songsMethod.setAccessible(true);

        @SuppressWarnings("unchecked")
        List<SongDto> songs =
                (List<SongDto>) songsMethod.invoke(
                        provider,
                        tracks
                );

        assertEquals(1, songs.size());
        assertEquals("Song", songs.get(0).title());
    }

    @Test
    void returnsEmptyListForInvalidInput() throws Exception {

        Method songsMethod =
                AudiusMusicProvider.class.getDeclaredMethod(
                        "songs",
                        JsonNode.class
                );

        songsMethod.setAccessible(true);

        @SuppressWarnings("unchecked")
        List<SongDto> songs =
                (List<SongDto>) songsMethod.invoke(
                        provider,
                        mapper.createObjectNode()
                );

        assertTrue(songs.isEmpty());
    }
}
