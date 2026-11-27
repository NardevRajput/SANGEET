import { apiUrl } from "../lib/api";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Pencil, Play, Shuffle, Trash2 } from "lucide-react";
import { albums, art, artists, byId, playlists, tracks } from "../data/music";
import { useLibrary } from "../context/Library";
import { usePlayer } from "../context/Player";
import { Card, Empty, Row, Section, TrackRow } from "../components/ui";
import { fmt } from "../lib/store";


const blockedTerms = [
  "mashup",
  "mash up",
  "nonstop mix",
  "non-stop mix",
  "dj remix",
  "full movie",
  "podcast",
  "episode",
  "audiobook",
  "interview",
  "karaoke",
];

// Known soundtrack titles are used to identify original album tracks.
// Audius search results are not assumed to belong to an album just because
// the album name appears somewhere in the song title.
const soundtrackTracks = {
  rockstar: [
    "Sadda Haq",
    "Kun Faya Kun",
    "Nadaan Parindey",
    "Jo Bhi Main",
    "Phir Se Ud Chala",
    "Hawa Hawa",
    "Aur Ho",
    "Tum Ho",
    "Katiya Karun",
    "Sheher Mein",
    "The Dichotomy of Fame",
  ],
  "kabir singh": [
    "Bekhayali",
    "Kaise Hua",
    "Tujhe Kitna Chahne Lage",
    "Mere Sohneya",
    "Yeh Aaina",
    "Pehla Pyaar",
    "Tera Ban Jaunga",
    "Mere Sohneya",
  ],
  "aashiqui 2": [
    "Tum Hi Ho",
    "Sunn Raha Hai",
    "Chahun Main Ya Naa",
    "Hum Mar Jayenge",
    "Meri Aashiqui",
    "Piya Aaye Na",
    "Bhula Dena",
    "Aasan Nahin Yahan",
    "Milne Hai Mujhse Aayi",
    "Aashiqui",
  ],
  "ae dil hai mushkil": [
    "Ae Dil Hai Mushkil",
    "Channa Mereya",
    "Bulleya",
    "The Breakup Song",
    "Cutiepie",
    "Alizeh",
    "Aaj Jaane Ki Zid Na Karo",
  ],
  brahmastra: [
    "Kesariya",
    "Deva Deva",
    "Dance Ka Bhoot",
    "Rasiya",
    "Jhoome Jo Pathaan",
  ],
  "yeh jawaani hai deewani": [
    "Badtameez Dil",
    "Balam Pichkari",
    "Kabira",
    "Ilahi",
    "Subhanallah",
    "Dilliwaali Girlfriend",
    "Ghagra",
    "Kabira Encore",
  ],
  animal: [
    "Arjan Vailly",
    "Hua Main",
    "Pehle Bhi Main",
    "Satranga",
    "Saari Duniya Jalaa Denge",
    "Kashmir",
    "Papa Meri Jaan",
  ],
  jawan: [
    "Chaleya",
    "Zinda Banda",
    "Not Ramaiya Vastavaiya",
    "Aararaari Raaro",
    "Faraatta",
  ],
};

const mixSearchTerms = {
  "daily mix": ["popular hits", "trending songs"],
  "focus music": ["instrumental focus", "ambient study music", "lofi beats"],
  "late night vibes": ["chill late night", "slow chill songs", "dreamy chill"],
  "workout hits": ["workout hits", "high energy music", "gym music"],
  "road trip": ["road trip songs", "driving music", "feel good hits"],
  "lofi vibes": ["lofi beats", "lofi chill", "study beats"],
  "party anthems": ["party hits", "dance party", "club hits"],
  "bollywood hits": ["Bollywood hits", "Hindi hit songs", "Bollywood party"],
  "chill mix": ["chill mix", "relaxing chill music"],
  "romantic mix": ["romantic songs", "love songs"],
};

function getMixQueries(playlist) {
  const name = normalizeTitle(playlist?.name);
  const configuredKey = Object.keys(mixSearchTerms).find(
    (key) => normalizeTitle(key) === name,
  );

  return configuredKey
    ? mixSearchTerms[configuredKey]
    : [`${playlist?.name || ""} music`, `${playlist?.name || ""} songs`];
}

function isBuiltInMix(playlist) {
  return Boolean(playlist && !playlist.user);
}

function normalizeTitle(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/\[[^\]]*\]/g, " ")
    .replace(
      /\b(feat|ft|featuring|official|audio|video|lyrics|lyrical)\b/g,
      " ",
    )
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function getExpectedTracks(albumName) {
  const key = normalizeTitle(albumName);
  const exactKey = Object.keys(soundtrackTracks).find((name) => {
    const known = normalizeTitle(name);
    return key === known || key.includes(known) || known.includes(key);
  });
  return exactKey ? soundtrackTracks[exactKey] : [];
}

function matchesExpectedTrack(songTitle, expectedTitle) {
  const actual = normalizeTitle(songTitle);
  const expected = normalizeTitle(expectedTitle);
  if (!actual || !expected) return false;

  // Audius titles sometimes append the film/artist name after a dash.
  return (
    actual === expected ||
    actual.startsWith(`${expected} `) ||
    actual.includes(` ${expected} `) ||
    actual.endsWith(` ${expected}`)
  );
}

function isUsableAudiusTrack(track) {
  const provider = String(track.provider || "").toLowerCase();
  const title = String(track.title || "").toLowerCase();

  return (
    provider.includes("audius") &&
    Boolean(track.audioSrc || track.streamUrl || track.previewUrl) &&
    title.trim().length > 0 &&
    !blockedTerms.some((term) => title.includes(term))
  );
}

function normalizeAudiusTrack(track, index, album) {
  const artwork =
    track.artwork ||
    track.artworkUrl ||
    track.coverUrl ||
    album.artwork ||
    album.image ||
    art(album.hue);

  // Playback uses the full stream URL returned by the selected music provider.
  const audioSrc = track.audioSrc || track.streamUrl || track.previewUrl || "";

  return {
    ...track,
    id: `audius-${track.id ?? index}`,
    provider: track.provider || "audius",
    title: track.title || track.trackName || "Unknown title",
    artistName: track.artistName || track.artist || "Unknown artist",
    albumName: track.albumName || track.album || album.name,
    artwork,
    audioSrc,
    previewUrl: "",
    duration:
      Number(track.duration) ||
      Math.round((Number(track.durationMs) || 0) / 1000),
    externalUrl: track.externalUrl || track.permalink || "",
    albumId: album.id,
    releaseYear: album.year,
  };
}

export default function Detail({ kind }) {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const nav = useNavigate();
  const lib = useLibrary();
  const { play } = usePlayer();

  const [audiusTracks, setAudiusTracks] = useState([]);
  const [similarTracks, setSimilarTracks] = useState([]);
  const [albumLoading, setAlbumLoading] = useState(false);
  const [albumError, setAlbumError] = useState("");
  const [remoteAlbum, setRemoteAlbum] = useState(null);
  const [remoteAlbumLoading, setRemoteAlbumLoading] = useState(false);
  const [remoteArtist, setRemoteArtist] = useState(null);
  const [remoteArtistLoading, setRemoteArtistLoading] = useState(false);
  const [artistError, setArtistError] = useState("");

  useEffect(() => {
    if (kind !== "album" || !String(id).startsWith("jiosaavn-")) {
      setRemoteAlbum(null);
      setRemoteAlbumLoading(false);
      return undefined;
    }

    const controller = new AbortController();

    async function loadRemoteAlbum() {
      setRemoteAlbumLoading(true);
      try {
        const albumId = String(id).slice("jiosaavn-".length);
        const response = await fetch(
          apiUrl(`/api/music/albums/jiosaavn/${encodeURIComponent(albumId)}`),
          { signal: controller.signal },
        );
        if (!response.ok) {
          const body = await response.json().catch(() => null);
          throw new Error(body?.message || "Could not load this album from JioSaavn.");
        }
        const result = await response.json();
        if (!controller.signal.aborted) {
          setRemoteAlbum({
            id,
            albumId,
            name: result.name || "Unknown album",
            artistName: result.artist || "Unknown artist",
            artistId: result.artistId || "",
            artwork: result.artworkUrl || "",
            image: result.artworkUrl || "",
            songs: Array.isArray(result.songs) ? result.songs : [],
            hue: 25,
            provider: "jiosaavn",
          });
        }
      } catch (error) {
        if (error.name !== "AbortError" && !controller.signal.aborted) {
          console.warn("JioSaavn album metadata loading failed:", error);
          setRemoteAlbum(null);
          setAlbumError(error.message || "Could not load album details.");
        }
      } finally {
        if (!controller.signal.aborted) setRemoteAlbumLoading(false);
      }
    }

    loadRemoteAlbum();
    return () => controller.abort();
  }, [kind, id]);

  // Artist pages are resolved from real JioSaavn artist IDs. Search results
  // provide full playable tracks; this avoids rendering the old fake local IDs.
  useEffect(() => {
    if (kind !== "artist" || !String(id).startsWith("jiosaavn-")) {
      setRemoteArtist(null);
      setRemoteArtistLoading(false);
      setArtistError("");
      return undefined;
    }

    const controller = new AbortController();
    const artistId = String(id).slice("jiosaavn-".length);
    const artistName = searchParams.get("name") || "";

    async function loadArtist() {
      if (!artistName) {
        setArtistError("Artist name is missing. Open the artist from the Artists page again.");
        return;
      }

      setRemoteArtistLoading(true);
      setArtistError("");
      try {
        const response = await fetch(
          apiUrl(`/api/music/search?q=${encodeURIComponent(artistName)}&limit=50`),
          { signal: controller.signal },
        );
        if (!response.ok) throw new Error(`Artist songs request failed (${response.status}).`);
        const payload = await response.json();
        const results = Array.isArray(payload) ? payload : [];
        const songs = results
          .filter((song) => String(song.provider || "").toLowerCase() === "jiosaavn")
          .filter((song) => String(song.artistId || "") === artistId ||
            String(song.artist || song.artistName || "").toLowerCase().includes(artistName.toLowerCase()))
          .filter((song) => song.audioSrc && (song.artworkUrl || song.artwork))
          .map((song, index) => ({
            ...song,
            id: `jiosaavn-${song.id || index}`,
            provider: "jiosaavn",
            title: song.title || "Unknown title",
            artistName: song.artist || song.artistName || artistName,
            albumName: song.album || song.albumName || "",
            artwork: song.artworkUrl || song.artwork,
            audioSrc: song.audioSrc,
            duration: Math.round((Number(song.durationMs) || 0) / 1000),
          }));

        const uniqueSongs = [...new Map(songs.map((song) => [song.id, song])).values()];
        if (!controller.signal.aborted) {
          setRemoteArtist({
            id: artistId,
            name: artistName,
            image: uniqueSongs[0]?.artwork || "",
            songs: uniqueSongs,
          });
          if (!uniqueSongs.length) {
            setArtistError("No playable tracks for this artist were returned by the music provider.");
          }
        }
      } catch (error) {
        if (error.name !== "AbortError" && !controller.signal.aborted) {
          setArtistError(error.message || "Could not load this artist.");
        }
      } finally {
        if (!controller.signal.aborted) setRemoteArtistLoading(false);
      }
    }

    loadArtist();
    return () => controller.abort();
  }, [kind, id, searchParams]);

  const localItem = useMemo(() => {
    if (kind === "playlist") {
      return [...lib.mine, ...playlists].find((playlist) => playlist.id === id);
    }
    if (kind === "album") {
      return albums.find((album) => album.id === id);
    }
    if (kind === "artist") {
      return artists.find((artist) => artist.id === id);
    }
    return undefined;
  }, [kind, id, lib.mine]);

  const item = localItem ||
    (kind === "album" ? remoteAlbum : kind === "artist" ? remoteArtist : null);
  const localList = useMemo(() => {
    if (kind === "playlist") {
      return (item?.trackIds || []).map(byId).filter(Boolean);
    }
    if (kind === "artist") {
      return remoteArtist?.songs || [];
    }
    if (kind === "album") {
      // Album detail uses real Audius search results, not sample tracks.
      return [];
    }
    return [];
  }, [kind, item, id, remoteArtist]);

  useEffect(() => {
    const isAlbum = kind === "album" && Boolean(item);
    const isBuiltInPlaylist =
      kind === "playlist" && Boolean(item) && isBuiltInMix(item);

    if (!isAlbum && !isBuiltInPlaylist) {
      setAudiusTracks([]);
      setSimilarTracks([]);
      setAlbumError("");
      setAlbumLoading(false);
      return undefined;
    }

    const controller = new AbortController();

    async function searchAudius(query) {
      const url = new URL(apiUrl("/api/music/search"), window.location.origin);
      url.search = new URLSearchParams({ q: query, limit: "50" }).toString();

      const response = await fetch(url.toString(), {
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`Music search failed (${response.status}).`);
      }

      const data = await response.json();
      return Array.isArray(data)
        ? data
        : data.results || data.tracks || data.songs || [];
    }

    function normalizeResults(results, contextItem) {
      return results
        .filter(isUsableAudiusTrack)
        .map((track, index) => normalizeAudiusTrack(track, index, contextItem));
    }

    function deduplicate(songs) {
      const seen = new Set();
      return songs.filter((song) => {
        const key = `${normalizeTitle(song.title)}|${normalizeTitle(song.artistName)}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    }

    async function loadAlbumOrMixTracks() {
      setAlbumLoading(true);
      setAlbumError("");
      setAudiusTracks([]);
      setSimilarTracks([]);

      try {
        if (isAlbum && item.provider === "jiosaavn") {
          const tracks = (item.songs || [])
            .filter((song) => song && song.audioSrc)
            .map((song, index) => ({
              ...song,
              id: `jiosaavn-${song.id ?? index}`,
              provider: "jiosaavn",
              title: song.title || "Unknown title",
              artistName: song.artist || song.artistName || item.artistName,
              albumName: song.album || song.albumName || item.name,
              artwork: song.artworkUrl || item.artwork || art(item.hue),
              audioSrc: song.audioSrc,
              previewUrl: "",
              duration: Math.round((Number(song.durationMs) || 0) / 1000),
            }));
          setAudiusTracks(tracks);
          setAlbumError(tracks.length ? "" : "No playable tracks were returned for this album.");
          setAlbumLoading(false);
          return;
        }

        if (isAlbum) {
          const expectedTitles = getExpectedTracks(item.name);

          // Search for known soundtrack titles individually; album-name matches
          // alone are not enough to classify a track as original soundtrack.
          const originalResults = expectedTitles.length
            ? await Promise.all(
                expectedTitles.map(async (expectedTitle) => {
                  try {
                    const rawResults = await searchAudius(expectedTitle);
                    return normalizeResults(rawResults, item).filter((song) =>
                      matchesExpectedTrack(song.title, expectedTitle),
                    );
                  } catch (error) {
                    if (error.name !== "AbortError") {
                      console.warn(
                        `Soundtrack search failed for "${expectedTitle}"`,
                        error,
                      );
                    }
                    return [];
                  }
                }),
              )
            : [];

          const originals = deduplicate(originalResults.flat());

          // Search the album first, then fall back to artist names so the
          // album page does not stay empty when Audius lacks the soundtrack.
          const artistNames = String(item.artistName || "")
            .split(/,|&| feat\.? | ft\.? | and /i)
            .map((name) => name.trim())
            .filter((name) => name.length >= 2)
            .slice(0, 3);

          const relatedQueries = [
            String(item.name || ""),
            `${item.name || ""} ${item.artistName || ""}`.trim(),
            ...artistNames,
          ].filter(Boolean);

          const relatedResults = await Promise.all(
            [...new Set(relatedQueries)].map(async (query) => {
              try {
                return normalizeResults(await searchAudius(query), item);
              } catch (error) {
                if (error.name !== "AbortError") {
                  console.warn(
                    `Related Audius search failed for "${query}"`,
                    error,
                  );
                }
                return [];
              }
            }),
          );

          const originalKeys = new Set(
            originals.map(
              (song) =>
                `${normalizeTitle(song.title)}|${normalizeTitle(song.artistName)}`,
            ),
          );

          const related = deduplicate(relatedResults.flat())
            .filter((song) => {
              const key = `${normalizeTitle(song.title)}|${normalizeTitle(song.artistName)}`;
              return !originalKeys.has(key);
            })
            .slice(0, 20);

          if (!controller.signal.aborted) {
            // If no verified soundtrack matches exist, show real playable
            // Audius results from the artist searches as the main list.
            setAudiusTracks(originals.length ? originals : related);
            setSimilarTracks(originals.length ? related : []);

            if (!originals.length) {
              setAlbumError(
                related.length
                  ? `Original soundtrack tracks nahi mile. Neeche artist ke available playable Audius songs dikhaye gaye hain.`
                  : `Audius par "${item.name}" ya artist ke liye playable songs nahi mile. Backend/API connection check karo.`,
              );
            }
          }
        } else {
          const queries = getMixQueries(item);
          const queryResults = await Promise.all(
            queries.map(async (query) => {
              try {
                return normalizeResults(await searchAudius(query), item);
              } catch (error) {
                if (error.name !== "AbortError") {
                  console.warn(`Mix search failed for "${query}"`, error);
                }
                return [];
              }
            }),
          );

          const allSongs = deduplicate(queryResults.flat()).slice(0, 40);

          if (!controller.signal.aborted) {
            setAudiusTracks(allSongs);
            if (!allSongs.length) {
              setAlbumError(
                `Audius par "${item.name}" ke liye playable songs nahi mile. Baad mein dobara try karo.`,
              );
            }
          }
        }
      } catch (error) {
        if (error.name !== "AbortError" && !controller.signal.aborted) {
          console.error("Audius tracks loading failed:", error);
          setAlbumError(
            "Audius tracks load nahi ho paaye. Backend aur music API configuration check karo.",
          );
        }
      } finally {
        if (!controller.signal.aborted) setAlbumLoading(false);
      }
    }

    loadAlbumOrMixTracks();
    return () => controller.abort();
  }, [kind, item]);

  if (!item) {
    if (remoteAlbumLoading || remoteArtistLoading) {
      return <p className="mt-6 text-sm text-mute">Loading album details…</p>;
    }
    return (
      <Empty
        title="Not found"
        text={kind === "artist" ? artistError || "Artist details are unavailable." : "This page doesn't exist. Try browsing from the sidebar."}
      />
    );
  }

  const list =
    kind === "album" || (kind === "playlist" && isBuiltInMix(item))
      ? audiusTracks
      : localList;
  const sub =
    kind === "playlist"
      ? item.desc
      : kind === "album"
        ? `${item.artistName} · ${item.year}`
        : "Artist";

  const title = item.name;
  const shuffled = () => [...list].sort(() => Math.random() - 0.5);
  const related =
    kind === "artist"
      ? artists.filter((artist) => artist.id !== id).slice(0, 5)
      : [];
  const artistAlbums =
    kind === "artist" ? albums.filter((album) => album.artistId === id) : [];

  const playList = (songs) => {
    if (songs.length) play(songs[0], songs);
  };

  return (
    <div className="mt-2">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end">
        <img
          src={
            kind === "album"
              ? item.artwork || item.image || art(item.hue)
              : kind === "artist"
                ? item.image || "/sangeet-logo.png"
                : item.artwork || art(item.hue)
          }
          alt={title}
          className={`h-44 w-44 object-cover ${
            kind === "artist" ? "rounded-full" : "rounded-2xl"
          }`}
        />

        <div>
          <h1 className="text-3xl font-semibold">{title}</h1>
          <p className="mt-1 text-sm text-mute">{sub}</p>
          <p className="text-sm text-mute">
            {((kind === "album" ||
              (kind === "playlist" && isBuiltInMix(item))) &&
            albumLoading) || (kind === "artist" && remoteArtistLoading)
              ? "Loading tracks from music provider..."
              : `${list.length} tracks · ${fmt(
                  list.reduce(
                    (sum, track) => sum + (Number(track.duration) || 0),
                    0,
                  ),
                )}`}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              disabled={!list.length}
              onClick={() => playList(list)}
              className="flex items-center gap-2 rounded-full bg-peach px-5 py-2 text-sm font-medium text-black disabled:opacity-40"
            >
              <Play size={16} fill="currentColor" />
              Play
            </button>

            <button
              disabled={!list.length}
              onClick={() => playList(shuffled())}
              className="flex items-center gap-2 rounded-full border border-line px-5 py-2 text-sm disabled:opacity-40"
            >
              <Shuffle size={16} />
              Shuffle
            </button>

            {item.user && (
              <>
                <button
                  onClick={() => {
                    const name = prompt("Rename playlist", item.name);
                    if (name?.trim()) lib.renamePlaylist(id, name.trim());
                  }}
                  className="flex items-center gap-1 text-sm text-mute"
                >
                  <Pencil size={14} />
                  Rename
                </button>

                <button
                  onClick={() => {
                    if (
                      confirm(`Delete "${item.name}"? This can't be undone.`)
                    ) {
                      lib.deletePlaylist(id);
                      nav("/playlists");
                    }
                  }}
                  className="flex items-center gap-1 text-sm text-mute"
                >
                  <Trash2 size={14} />
                  Delete
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="mt-6">
        {kind === "album" && albumLoading ? (
          <p className="py-6 text-sm text-mute">
            Searching Audius for matching tracks...
          </p>
        ) : list.length ? (
          list.map((track, index) => (
            <TrackRow
              key={track.id}
              t={track}
              n={index + 1}
              list={list}
              onRemove={
                item.user
                  ? (trackId) => lib.removeFromPlaylist(id, trackId)
                  : undefined
              }
            />
          ))
        ) : (
          <Empty
            title={
              kind === "album" || (kind === "playlist" && isBuiltInMix(item))
                ? "No matching album tracks"
                : kind === "artist" ? "No artist tracks available" : "No tracks yet"
            }
            text={
              kind === "album" || (kind === "playlist" && isBuiltInMix(item))
                ? albumError || "No playable tracks were returned."
                : kind === "artist" ? artistError || "No playable tracks were returned." : "Use “Add to…” on any track to add it here."
            }
          />
        )}
      </div>

      {kind === "album" && !albumLoading && similarTracks.length > 0 && (
        <Section title="More Like This">
          <div className="mt-2">
            {similarTracks.map((track, index) => (
              <TrackRow
                key={`related-${track.id}`}
                t={track}
                n={index + 1}
                list={similarTracks}
              />
            ))}
          </div>
        </Section>
      )}

      {artistAlbums.length > 0 && (
        <Section title="Albums">
          <Row>
            {artistAlbums.map((album) => (
              <Card
                key={album.id}
                to={"/albums/" + album.id}
                img={album.artwork || album.image || art(album.hue)}
                title={album.name}
                sub={String(album.year)}
              />
            ))}
          </Row>
        </Section>
      )}

      {related.length > 0 && (
        <Section title="Related Artists">
          <Row cols="md:grid-cols-5">
            {related.map((artist) => (
              <Card
                key={artist.id}
                round
                to={"/artists/" + artist.id}
                img={artist.image || art(artist.hue)}
                title={artist.name}
              />
            ))}
          </Row>
        </Section>
      )}

      {kind === "album" && item.artistId && (
          <p className="mt-6 text-sm">
            <Link className="text-peach" to={"/artists/" + item.artistId}>
              More from {item.artistName}
            </Link>
          </p>
        )}
    </div>
  );
}
