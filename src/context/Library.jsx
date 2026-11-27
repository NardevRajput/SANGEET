import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import { useLS } from "../lib/store";
import { useAuth } from "./Auth";
import { tracks, byId } from "../data/music";
import { apiUrl } from "../lib/api";

const Ctx = createContext(null);

export const useLibrary = () => useContext(Ctx);

async function api(path, options = {}) {
  const response = await fetch(apiUrl(path), {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      "X-Requested-With": "SANGEET",
      ...options.headers,
    },
  });

  if (response.status === 204) return null;

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.message || data?.detail || `Request failed (${response.status})`,
    );
  }

  return data;
}

function recentKey(item) {
  if (typeof item === "string" || typeof item === "number") {
    return String(item);
  }

  return item?.provider && item?.id
    ? `${item.provider}:${item.id}`
    : item?.id != null
      ? String(item.id)
      : "";
}

function toSongDto(song) {
  return {
    provider: song.provider || "sangeet",
    id: String(song.id),
    title: song.title || "Unknown song",
    artist: song.artistName || song.artist || "Unknown artist",
    album: song.albumName || song.album || "",
    artworkUrl: song.artworkUrl || song.artwork || "",
    durationMs: song.durationMs || Math.round((song.duration || 0) * 1000),
    previewUrl: song.previewUrl || "",
    externalUrl: song.externalUrl || "",
    artistId: song.artistId ? String(song.artistId) : null,
    albumId: song.albumId ? String(song.albumId) : null,
  };
}

function fromSongDto(song) {
  const local = byId(song.id);

  if (local) return local;

  return {
    id: String(song.id),
    provider: song.provider,
    title: song.title || "Unknown song",
    artistName: song.artist || "Unknown artist",
    albumName: song.album || "",
    artwork: song.artworkUrl || "",
    duration: Math.round((song.durationMs || 0) / 1000),
    audioSrc: song.previewUrl || "",
    externalUrl: song.externalUrl || "",
    artistId: song.artistId || null,
    albumId: song.albumId || null,
  };
}

function playlistFromDto(playlist) {
  const songs = (playlist.songs || []).map(fromSongDto);

  return {
    id: String(playlist.id),
    name: playlist.name,
    desc: "",
    hue: 180,
    trackIds: songs.map((song) => song.id),
    songs,
    user: true,
  };
}

export function LibraryProvider({ children }) {
  const { user, loading: authLoading } = useAuth();

  const [liked, setLiked] = useLS("liked", []);
  const [recent, setRecent] = useLS("recent", []);
  const [mine, setMine] = useLS("playlists", []);
  const [downloads, setDownloads] = useLS("downloads", []);
  const [likedSongs, setLikedSongs] = useLS("likedSongs", []);
  const [searches, setSearches] = useLS("searches", []);
  const [toast, setToast] = useState("");

  const [libraryLoading, setLibraryLoading] = useState(false);
  const requestId = useRef(0);

  const say = useCallback((message) => {
    setToast(message);
    setTimeout(() => setToast(""), 2200);
  }, []);

  const resolveSong = useCallback((id) => {
    if (typeof id === "object" && id !== null) return id;
    return byId(String(id));
  }, []);

  const loadLibrary = useCallback(async () => {
    if (!user) {
      setLiked([]);
      setRecent([]);
      setMine([]);
      setLibraryLoading(false);
      return;
    }

    const currentRequest = ++requestId.current;
    setLibraryLoading(true);

    try {
      const [favoriteData, playlistData, historyData] = await Promise.all([
        api("/api/favorites"),
        api("/api/playlists"),
        api("/api/history"),
      ]);

      if (currentRequest !== requestId.current) return;

      setLiked((favoriteData || []).map((song) => String(song.id)));
      setLikedSongs((favoriteData || []).map(fromSongDto).filter((song) => song?.id));

      if ((historyData || []).length) {
        setRecent(
          (historyData || []).map(fromSongDto).filter((song) => song?.id),
        );
      }

      setMine((playlistData || []).map(playlistFromDto));
    } catch (error) {
      console.error("Unable to load library from backend:", error);
      say(`Library sync failed: ${error.message}`);
    } finally {
      if (currentRequest === requestId.current) {
        setLibraryLoading(false);
      }
    }
  }, [user, setLiked, setRecent, setMine, say]);

  useEffect(() => {
    if (authLoading) return;

    loadLibrary();

    return () => {
      requestId.current += 1;
    };
  }, [authLoading, user?.id, loadLibrary]);

  const toggleLike = useCallback(
    async (id) => {
      const song = resolveSong(id);

      if (!song) {
        say("Song not found");
        return;
      }

      const songId = String(song.id);
      const wasLiked = liked.includes(songId);

      // Update the interface immediately.
      setLiked((current) =>
        wasLiked
          ? current.filter((item) => item !== songId)
          : [songId, ...current],
      );
      setLikedSongs((current) =>
        wasLiked
          ? current.filter((item) => String(item.id) !== songId)
          : [{ ...song, id: songId }, ...current.filter((item) => String(item.id) !== songId)],
      );

      try {
        if (wasLiked) {
          await api(
            `/api/favorites/${encodeURIComponent(song.provider || "sangeet")}/${encodeURIComponent(songId)}`,
            { method: "DELETE" },
          );
          say("Removed from Liked Songs");
        } else {
          await api("/api/favorites", {
            method: "POST",
            body: JSON.stringify(toSongDto(song)),
          });
          say("Added to Liked Songs");
        }
      } catch (error) {
        setLiked((current) =>
          wasLiked
            ? [songId, ...current.filter((item) => item !== songId)]
            : current.filter((item) => item !== songId),
        );
        setLikedSongs((current) =>
          wasLiked
            ? [song, ...current.filter((item) => String(item.id) !== songId)]
            : current.filter((item) => String(item.id) !== songId),
        );
        say(`Like failed: ${error.message}`);
      }
    },
    [liked, resolveSong, setLiked, say],
  );

  const toggleDownload = useCallback(
    (value) => {
      const song = resolveSong(value);
      if (!song?.id) {
        say("Song details are unavailable. Please try again.");
        return;
      }

      const songId = String(song.id);
      const exists = downloads.some((item) =>
        String(typeof item === "object" ? item.id : item) === songId
      );

      setDownloads((current) =>
        exists
          ? current.filter((item) =>
              String(typeof item === "object" ? item.id : item) !== songId
            )
          : [{ ...song, id: songId }, ...current.filter((item) =>
              String(typeof item === "object" ? item.id : item) !== songId
            )],
      );

      say(exists ? "Removed from Downloads" : "Added to Downloads");
    },
    [downloads, resolveSong, setDownloads, say],
  );

  const addRecent = useCallback(
    async (id) => {
      const song = resolveSong(id);
      if (!song) return;

      const normalizedSong = {
        ...song,
        id: String(song.id),
        title: song.title || "Unknown song",
        artistName: song.artistName || song.artist || "Unknown artist",
        artwork: song.artwork || song.artworkUrl || "",
        duration:
          Number(song.duration) ||
          Math.round((Number(song.durationMs) || 0) / 1000),
        audioSrc: song.audioSrc || song.streamUrl || song.previewUrl || "",
      };
      const songKey = recentKey(normalizedSong);

      // Store the full song so external Audius tracks can be restored after reopening the app.
      setRecent((current) =>
        [
          normalizedSong,
          ...current.filter((item) => recentKey(item) !== songKey),
        ].slice(0, 30),
      );

      if (!user) return;

      try {
        await api("/api/history", {
          method: "POST",
          body: JSON.stringify(toSongDto(song)),
        });
      } catch (error) {
        console.error("Unable to save play history:", error);
      }
    },
    [resolveSong, setRecent, user],
  );

  const clearRecent = useCallback(() => {
    setRecent([]);
    say("Recently Played cleared locally");
  }, [setRecent, say]);

  const addSearch = useCallback(
    (query) => {
      const value = query.trim();
      if (!value) return;

      setSearches((current) =>
        [value, ...current.filter((item) => item !== value)].slice(0, 8),
      );
    },
    [setSearches],
  );

  const clearSearches = useCallback(() => {
    setSearches([]);
  }, [setSearches]);

  const createPlaylist = useCallback(
    async (name, desc = "") => {
      const cleanName = name.trim();

      if (!cleanName) {
        say("Enter a playlist name");
        return null;
      }

      try {
        const created = await api("/api/playlists", {
          method: "POST",
          body: JSON.stringify({ name: cleanName }),
        });

        const playlist = {
          ...playlistFromDto(created),
          desc,
        };

        setMine((current) => [
          playlist,
          ...current.filter((item) => item.id !== playlist.id),
        ]);

        say("Playlist created");
        return playlist;
      } catch (error) {
        say(`Playlist creation failed: ${error.message}`);
        return null;
      }
    },
    [setMine, say],
  );

  const renamePlaylist = useCallback(
    async (id, name) => {
      const cleanName = name.trim();
      if (!cleanName) return;

      try {
        const updated = await api(`/api/playlists/${encodeURIComponent(id)}`, {
          method: "PUT",
          body: JSON.stringify({ name: cleanName }),
        });

        setMine((current) =>
          current.map((playlist) =>
            playlist.id === String(id)
              ? { ...playlist, name: updated.name }
              : playlist,
          ),
        );

        say("Playlist renamed");
      } catch (error) {
        say(`Rename failed: ${error.message}`);
      }
    },
    [setMine, say],
  );

  const deletePlaylist = useCallback(
    async (id) => {
      try {
        await api(`/api/playlists/${encodeURIComponent(id)}`, {
          method: "DELETE",
        });

        setMine((current) =>
          current.filter((playlist) => playlist.id !== String(id)),
        );

        say("Playlist deleted");
      } catch (error) {
        say(`Delete failed: ${error.message}`);
      }
    },
    [setMine, say],
  );

  const addToPlaylist = useCallback(
    async (playlistId, trackId) => {
      const song = resolveSong(trackId);

      if (!song) {
        say("Song not found");
        return;
      }

      try {
        const updated = await api(
          `/api/playlists/${encodeURIComponent(playlistId)}/tracks`,
          {
            method: "POST",
            body: JSON.stringify(toSongDto(song)),
          },
        );

        setMine((current) =>
          current.map((playlist) =>
            playlist.id === String(playlistId)
              ? playlistFromDto(updated)
              : playlist,
          ),
        );

        say("Added to playlist");
      } catch (error) {
        say(`Add to playlist failed: ${error.message}`);
      }
    },
    [resolveSong, setMine, say],
  );

  const removeFromPlaylist = useCallback(
    async (playlistId, trackId) => {
      const playlist = mine.find((item) => item.id === String(playlistId));

      const song =
        playlist?.songs?.find((item) => String(item.id) === String(trackId)) ||
        resolveSong(trackId);

      if (!song) return;

      try {
        const updated = await api(
          `/api/playlists/${encodeURIComponent(playlistId)}/tracks/${encodeURIComponent(song.provider || "sangeet")}/${encodeURIComponent(song.id)}`,
          { method: "DELETE" },
        );

        setMine((current) =>
          current.map((item) =>
            item.id === String(playlistId) ? playlistFromDto(updated) : item,
          ),
        );
      } catch (error) {
        say(`Remove failed: ${error.message}`);
      }
    },
    [mine, resolveSong, setMine, say],
  );

  const resetAll = useCallback(() => {
    Object.keys(localStorage)
      .filter((key) => key.startsWith("sangeet:v1:"))
      .forEach((key) => localStorage.removeItem(key));

    location.href = "/login";
  }, []);

  const value = {
    liked,
    likedSongs,
    recent,
    mine,
    downloads,
    searches,
    toast,
    libraryLoading,
    say,
    toggleLike,
    toggleDownload,
    addRecent,
    clearRecent,
    addSearch,
    clearSearches,
    createPlaylist,
    renamePlaylist,
    deletePlaylist,
    addToPlaylist,
    removeFromPlaylist,
    resetAll,
    refreshLibrary: loadLibrary,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
