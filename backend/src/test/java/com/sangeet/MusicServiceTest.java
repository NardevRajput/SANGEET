package com.sangeet;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import org.junit.jupiter.api.Test;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.sangeet.common.ApiException;
import com.sangeet.music.MusicProvider;
import com.sangeet.music.MusicService;
import com.sangeet.music.SongDto;

class MusicServiceTest {

    static final SongDto S = new SongDto(
            "1",
            "audius",
            "T",
            "A",
            "B",
            "",
            1000,
            null,
            null,
            null,
            null
    );

    @Test
    void returnsProviderResultsAndKeepsMissingPreviewNull() {

        MusicProvider provider = mock(MusicProvider.class);

        when(provider.name()).thenReturn("audius");
        when(provider.search("x", 24)).thenReturn(List.of(S));

        List<SongDto> result =
                new MusicService(List.of(provider)).search("x", 24);

        assertEquals(1, result.size());
        assertNull(result.get(0).previewUrl());
    }

    @Test
    void providerFailureIsPropagatedNotFaked() {

        MusicProvider provider = mock(MusicProvider.class);

        when(provider.search(any(), anyInt()))
                .thenThrow(new ApiException(502, "down"));

        ApiException exception = assertThrows(
                ApiException.class,
                () -> new MusicService(List.of(provider)).search("x", 5)
        );

        assertEquals(502, exception.status());
    }

    @Test
    void blankQueryRejected() {

        ApiException exception = assertThrows(
                ApiException.class,
                () -> new MusicService(List.of()).search("  ", 5)
        );

        assertEquals(400, exception.status());
    }

    @Test
    void emptyResultsAreEmptyList() {

        MusicProvider provider = mock(MusicProvider.class);

        when(provider.name()).thenReturn("audius");
        when(provider.search(any(), anyInt())).thenReturn(List.of());

        List<SongDto> result =
                new MusicService(List.of(provider)).search("zzz", 5);

        assertTrue(result.isEmpty());
    }

    @Test
    void lookupRejectsBadIdAndUnknownProvider() {

        MusicProvider provider = mock(MusicProvider.class);

        when(provider.name()).thenReturn("audius");

        MusicService service = new MusicService(List.of(provider));

        // Invalid ID
        ApiException badId = assertThrows(
                ApiException.class,
                () -> service.track("audius", "bad/id")
        );

        assertEquals(400, badId.status());

        // Unknown provider
        ApiException unknownProvider = assertThrows(
                ApiException.class,
                () -> service.track("nope", "123")
        );

        assertEquals(404, unknownProvider.status());
    }

    @Test
    void missingTrackIs404() {

        MusicProvider provider = mock(MusicProvider.class);

        when(provider.name()).thenReturn("audius");
        when(provider.track("9")).thenReturn(Optional.empty());

        ApiException exception = assertThrows(
                ApiException.class,
                () -> new MusicService(List.of(provider)).track("audius", "9")
        );

        assertEquals(404, exception.status());
    }
}