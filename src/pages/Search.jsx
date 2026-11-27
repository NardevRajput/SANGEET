import { apiUrl } from "../lib/api";
import { useSearchParams, Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { art, genres, playlists } from "../data/music";
import { useLibrary } from "../context/Library";
import { Card, Empty, Row, TrackRow } from "../components/ui";

const TABS = ["All", "Songs", "Artists", "Albums", "Playlists"];

const BLOCKED_TRACK_TERMS = [
  "mashup", "mash up", "nonstop", "non-stop", "dj remix", "remix",
  "slowed", "reverb", " ringtone", "ringtone", "notification tone",
  "karaoke", "cover song", "cover version", "tribute", "8d audio",
  "sped up", "speed up", "nightcore", "loop", "full movie", "podcast",
];

function cleanText(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function isWantedTrack(song) {
  const searchable = cleanText(`${song.title} ${song.artistName} ${song.albumName}`);
  return Boolean(song.title && song.artistName && song.audioSrc && song.artwork) &&
    !BLOCKED_TRACK_TERMS.some((term) => searchable.includes(cleanText(term)));
}

function normalizeSong(song, index) {
  const provider = String(song.provider || "unknown").toLowerCase();
  const isAudius = provider.includes("audius");
  const durationValue = Number(song.durationMs ?? song.duration ?? 0);
  const duration = Number.isFinite(durationValue)
    ? Math.round(song.durationMs != null ? durationValue / 1000 : durationValue)
    : 0;

  return {
    id: `${provider}-${song.id ?? index}`,
    provider,
    title: song.title || song.trackName || "Unknown title",
    artistName: song.artist || song.artistName || "Unknown artist",
    albumName: song.album || song.albumName || "Unknown album",
    artwork: song.artworkUrl || song.artwork || song.coverUrl || song.imageUrl || "",
    audioSrc: isAudius
      ? song.audioSrc || song.streamUrl || song.streamUrlTemplate || ""
      : song.audioSrc || "",
    previewUrl: isAudius ? "" : song.previewUrl || "",
    duration,
    externalUrl: song.externalUrl || song.permalink || "",
    artistId: song.artistId || "",
    albumId: song.albumId || "",
  };
}

function deduplicateSongs(items) {
  const seen = new Set();
  return items.filter((song) => {
    const key = `${cleanText(song.title)}|${cleanText(song.artistName)}`;
    if (!song.id || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

const GENRE_STYLES = [
  {
    background:
      "linear-gradient(135deg, #f7b267 0%, #b94b52 52%, #241522 100%)",
    accent: "#ffd6a5",
  },
  {
    background:
      "linear-gradient(135deg, #c084fc 0%, #7546a8 55%, #20142f 100%)",
    accent: "#e9d5ff",
  },
  {
    background:
      "linear-gradient(135deg, #ff9a62 0%, #d94f3d 52%, #321b1b 100%)",
    accent: "#ffe0c2",
  },
  {
    background:
      "linear-gradient(135deg, #66d9c8 0%, #287e91 55%, #10212d 100%)",
    accent: "#c7fff4",
  },
];

export default function Search() {
  const [sp, setSp] = useSearchParams();
  const query = sp.get("q") || "";
  const q = query.trim();
  const [tab, setTab] = useState("All");
  const [songs, setSongs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [genreArtworkMap, setGenreArtworkMap] = useState({});
  const { searches, clearSearches, mine } = useLibrary();

  // Genre artwork is discovered through SANGEET's configured music providers.
  useEffect(() => {
    const genreTerms = {
      Bollywood: "Bollywood soundtrack",
      Pop: "pop music album",
      Romantic: "romantic songs album",
      Classical: "classical violin orchestra album",
      "Hip-Hop": "hip hop album",
      Electronic: "electronic dance music album",
      Indie: "indie acoustic album",
      Rock: "rock music guitar album",
      Jazz: "jazz saxophone album",
      "Lo-fi": "lofi chill beats album",
      Devotional: "Indian devotional music album",
      Workout: "workout music album",
    };
    let cancelled = false;

    async function fetchArtwork(genre) {
      const term = genreTerms[genre.name] || `${genre.name} music album`;
      try {
        const response = await fetch(
          apiUrl(`/api/music/search?q=${encodeURIComponent(term)}&limit=12`),
        );
        if (!response.ok) return [genre.name, ""];
        const results = await response.json();
        const match = (Array.isArray(results) ? results : []).find(
          (item) => item.artworkUrl || item.artwork || item.coverUrl || item.imageUrl,
        );
        const artwork =
          match?.artworkUrl || match?.artwork || match?.coverUrl || match?.imageUrl || "";
        return [genre.name, artwork];
      } catch {
        return [genre.name, ""];
      }
    }

    Promise.all(genres.map(fetchArtwork)).then((entries) => {
      if (!cancelled) setGenreArtworkMap(Object.fromEntries(entries));
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!q) {
      setSongs([]);
      setError("");
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");

      try {
        const url = apiUrl(`/api/music/search?q=${encodeURIComponent(q)}&limit=30`);

        const response = await fetch(url, {
          signal: controller.signal,
        });

        if (!response.ok) {
          const body = await response.json().catch(() => null);
          throw new Error(
            body?.message ||
              body?.detail ||
              `Music API error (${response.status})`,
          );
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
          throw new Error("Unexpected response from music API.");
        }

        const normalized = data.map(normalizeSong).filter(isWantedTrack);
        setSongs(deduplicateSongs(normalized));
      } catch (err) {
        if (err.name !== "AbortError") {
          setSongs([]);
          setError(
            err.message ||
              "Could not load songs. Check whether the backend is running.",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [q]);

  const artists = [
    ...new Map(
      songs.map((song) => [
        song.artistName,
        {
          id: song.artistId ? `jiosaavn-${song.artistId}` : song.artistName,
          artistId: song.artistId || "",
          name: song.artistName,
          artwork: song.artwork,
        },
      ]),
    ).values(),
  ];

  const liveAlbums = [
    ...new Map(
      songs.map((song) => [
        `${song.albumName}-${song.artistName}`,
        {
          id: song.albumId ? `jiosaavn-${song.albumId}` : song.albumName,
          name: song.albumName,
          artistName: song.artistName,
          artwork: song.artwork,
        },
      ]),
    ).values(),
  ];

  const localPlaylists = [...mine, ...playlists].filter((p) =>
    p.name.toLowerCase().includes(q.toLowerCase()),
  );

  const on = (name) => tab === "All" || tab === name;
  const noResults =
    !loading &&
    !error &&
    songs.length === 0 &&
    artists.length === 0 &&
    liveAlbums.length === 0 &&
    localPlaylists.length === 0;

  return (
    <div className="mt-2">
      {!q ? (
        <div className="mt-6">
          {searches.length > 0 && (
            <>
              <div className="flex items-center gap-3 text-sm">
                <b>Recent searches</b>
                <button onClick={clearSearches} className="text-mute">
                  Clear
                </button>
              </div>

              <div className="mt-2 flex flex-wrap gap-2">
                {searches.map((s) => (
                  <button
                    key={s}
                    onClick={() => setSp({ q: s })}
                    className="rounded-full bg-card px-3 py-1 text-sm"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </>
          )}

          <b className="mt-6 block text-sm">Popular genres</b>
          <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {genres.map((g, index) => {
              const palette = GENRE_STYLES[index % GENRE_STYLES.length];
              const image =
                genreArtworkMap[g.name] || g.image || g.artwork || g.art || "";

              return (
                <Link
                  key={g.id}
                  to={"/search?q=" + encodeURIComponent(g.name)}
                  className="group relative flex h-40 items-end overflow-hidden rounded-xl border border-white/10 p-3 text-sm font-semibold shadow-lg transition duration-200 hover:-translate-y-1 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-peach sm:h-44 sm:p-4"
                  style={{ background: palette.background }}
                >
                  {image && (
                    <img
                      src={image}
                      alt=""
                      aria-hidden="true"
                      loading="lazy"
                      onError={(event) => {
                        event.currentTarget.style.display = "none";
                      }}
                      className="absolute inset-0 z-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  )}

                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-[1]"
                    style={{
                      background:
                        "linear-gradient(to top, rgba(5,7,12,.88), rgba(5,7,12,.24) 68%, rgba(5,7,12,.12))",
                    }}
                  />

                  <span className="pointer-events-none absolute left-3 top-3 z-10 text-[9px] font-bold uppercase tracking-[0.14em] text-white/90 sm:left-4 sm:top-4">
                    SANGEET • MUSIC
                  </span>

                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-4 -top-5 z-[2] h-28 w-28 rounded-full opacity-20 blur-[1px] transition-transform duration-300 group-hover:scale-110"
                    style={{ background: palette.accent }}
                  />

                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-0 right-5 z-[3] flex h-14 items-end gap-1 opacity-60 transition-opacity group-hover:opacity-85"
                  >
                    {[18, 36, 25, 48, 30, 40, 22].map((height, barIndex) => (
                      <span
                        key={barIndex}
                        className="w-[3px] rounded-t-full bg-white"
                        style={{ height }}
                      />
                    ))}
                  </span>

                  <span className="relative z-10 block max-w-[85%] truncate text-base font-bold leading-tight text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] sm:text-lg">
                    {g.name}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      ) : (
        <div>
          <div className="mt-4 flex gap-2 overflow-x-auto noscroll">
            {TABS.map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`shrink-0 rounded-full px-4 py-1.5 text-sm ${
                  tab === t ? "bg-peach text-black" : "bg-card text-mute"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {loading && (
            <p className="mt-6 text-sm text-mute">Searching...</p>
          )}

          {!loading && (error || noResults) && (
            <div className="mt-10 flex flex-col items-center justify-center rounded-2xl border border-line bg-panel px-5 py-10 text-center">
              <svg viewBox="0 0 220 160" role="img" aria-label="Cute cat looking for music"
                className="mb-5 h-36 w-52 max-w-full" xmlns="http://www.w3.org/2000/svg">
                <ellipse cx="110" cy="143" rx="62" ry="9" fill="#202426" />
                <path d="M63 63 52 19 91 43M157 63l11-44-39 24" fill="#ffbd8d" stroke="#f3a36f" strokeWidth="5" strokeLinejoin="round" />
                <path d="M66 67c0-28 19-48 44-48s44 20 44 48v34c0 23-19 38-44 38s-44-15-44-38Z" fill="#f4b27f" />
                <path d="M81 85c5-5 11-5 16 0M123 85c5-5 11-5 16 0" fill="none" stroke="#382b2a" strokeWidth="4" strokeLinecap="round" />
                <path d="m105 99 5 4 5-4" fill="#a94e55" />
                <path d="M110 103c-2 7-8 8-12 5M110 103c2 7 8 8 12 5" fill="none" stroke="#382b2a" strokeWidth="2.5" strokeLinecap="round" />
                <path d="M66 100 37 94M66 111 36 115M154 100l29-6M154 111l30 4" stroke="#382b2a" strokeWidth="2" strokeLinecap="round" />
                <circle cx="31" cy="47" r="5" fill="#ffbd8d" />
                <path d="m184 40 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill="#ffbd8d" />
              </svg>
              <h2 className="text-lg font-semibold">Not found</h2>
              <p className="mt-2 max-w-sm text-sm text-mute">
                We couldn't find results for “{query}”. Try another song or artist.
              </p>
            </div>
          )}

          {on("Songs") && songs.length > 0 && (
            <div className="mt-5">
              <h2 className="mb-2 font-semibold">Songs</h2>
              {songs.map((song, i) => (
                <TrackRow key={song.id} t={song} n={i + 1} list={songs} />
              ))}
            </div>
          )}

          {on("Artists") && artists.length > 0 && (
            <div className="mt-5">
              <h2 className="mb-2 font-semibold">Artists</h2>
              <Row>
                {artists.map((artist) => (
                  <Card
                    key={artist.id}
                    to={`/artists/${artist.id}?name=${encodeURIComponent(artist.name)}`}
                    round
                    img={artist.artwork}
                    title={artist.name}
                  />
                ))}
              </Row>
            </div>
          )}

          {on("Albums") && liveAlbums.length > 0 && (
            <div className="mt-5">
              <h2 className="mb-2 font-semibold">Albums</h2>
              <Row>
                {liveAlbums.map((album) => (
                  <Card
                    key={`${album.id}-${album.artistName}`}
                    to={"/albums/" + album.id}
                    img={album.artwork}
                    title={album.name}
                    sub={album.artistName}
                  />
                ))}
              </Row>
            </div>
          )}

          {on("Playlists") && localPlaylists.length > 0 && (
            <div className="mt-5">
              <h2 className="mb-2 font-semibold">Playlists</h2>
              <Row>
                {localPlaylists.map((p) => (
                  <Card
                    key={p.id}
                    to={"/playlists/" + p.id}
                    img={art(p.hue || 20)}
                    title={p.name}
                  />
                ))}
              </Row>
            </div>
          )}

          {on("Songs") && songs.length > 0 && (
            <p className="mt-4 text-xs text-mute">
              Audius tracks use their available full-track stream. Availability
              depends on the source track and its streaming permissions.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
