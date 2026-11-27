import { apiUrl } from "../lib/api";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Play } from "lucide-react";
import { albums, art, byId, playlists, tracks } from "../data/music";
import { usePlayer } from "../context/Player";
import { useLibrary } from "../context/Library";
import { Card, Empty, Row, Section } from "../components/ui";


const ARTISTS = [
  { name: "Arijit Singh", hue: 22 },
  { name: "Shreya Ghoshal", hue: 205 },
  { name: "Pritam", hue: 300 },
  { name: "A. R. Rahman", hue: 145 },
  { name: "Sonu Nigam", hue: 260 },
  { name: "Vishal Mishra", hue: 180 },
  { name: "Neha Kakkar", hue: 330 },
  { name: "Jubin Nautiyal", hue: 260 },
  { name: "Darshan Raval", hue: 140 },
  { name: "Diljit Dosanjh", hue: 200 },
];

const tabs = ["All", "Music", "Podcasts", "Playlists", "Albums"];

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

function isAllowedSong(song) {
  const title = String(song.title || song.trackName || "").toLowerCase();
  const type = String(song.contentType || song.type || "").toLowerCase();

  if (!title.trim() || title === "unknown title") return false;

  if (
    type.includes("podcast") ||
    type.includes("episode") ||
    type.includes("audiobook")
  ) {
    return false;
  }

  return !blockedTerms.some((term) => title.includes(term));
}

function normalizeSong(song, index) {
  const provider = String(song.provider || "").toLowerCase();
  const isAudius = provider.includes("audius");
  const rawArtwork =
    song.artworkUrl || song.artwork || song.coverUrl || song.imageUrl || "";

  const artwork = String(rawArtwork)
    .replace(/\/[0-9]+x[0-9]+bb\./i, "/600x600bb.")
    .replace(/\/[0-9]+x[0-9]+bb-/i, "/600x600bb-");

  // Prefer complete provider streams. Never use short preview clips as full tracks.
  const audioSrc =
    song.audioSrc ||
    song.streamUrl ||
    song.streamUrlTemplate ||
    (isAudius ? song.previewUrl || "" : "");

  return {
    id: `music-${song.id ?? index}`,
    provider: song.provider || "unknown",
    title: song.title || song.trackName || "Unknown title",
    artistName: song.artist || song.artistName || "Unknown artist",
    albumName: song.album || song.albumName || "Unknown album",
    artwork,
    audioSrc,
    previewUrl: "",
    duration: Math.round((song.durationMs || song.duration || 0) / 1000),
    externalUrl: song.externalUrl || song.permalink || "",
    artistId: song.artistId || "",
    albumId: song.albumId || "",
    releaseDate: song.releaseDate || song.release_date || "",
    contentType: song.contentType || song.type || "music",
  };
}

function getAlbumArtwork(album) {
  return (
    album.artwork ||
    album.coverUrl ||
    album.imageUrl ||
    album.image ||
    art(album.hue)
  );
}

function getPlaylistArtwork(playlist) {
  return (
    playlist.artwork ||
    playlist.coverUrl ||
    playlist.imageUrl ||
    playlist.image ||
    art(playlist.hue)
  );
}

async function fetchMusicArtwork(query, signal) {
  try {
    const response = await fetch(
      apiUrl(`/api/music/search?q=${encodeURIComponent(query)}&limit=12`),
      { signal },
    );
    if (!response.ok) return "";
    const data = await response.json();
    const songs = Array.isArray(data) ? data : [];
    const match = songs.find((song) =>
      Boolean(song.artworkUrl || song.artwork || song.coverUrl || song.imageUrl),
    );
    return match?.artworkUrl || match?.artwork || match?.coverUrl || match?.imageUrl || "";
  } catch (error) {
    if (error.name !== "AbortError") {
      console.warn("SANGEET artwork lookup unavailable:", query, error);
    }
    return "";
  }
}

async function fetchMixArtwork(playlist, signal) {
  const searchTerms = {
    "daily mix": "popular music hits",
    "focus music": "instrumental focus music",
    "late night vibes": "chill late night music",
    "workout hits": "workout music",
    "road trip": "road trip music",
    "lofi vibes": "lofi chill music",
    "party anthems": "party hits",
    "bollywood hits": "Bollywood hits",
    "chill mix": "chill music",
    "romantic mix": "romantic songs",
  };
  const key = String(playlist.name || "").toLowerCase();
  const term = searchTerms[key] || `${playlist.name} music`;
  return fetchMusicArtwork(term, signal);
}

async function fetchArtistImage(artistName, signal) {
  try {
    const url = new URL("https://en.wikipedia.org/w/api.php");

    url.search = new URLSearchParams({
      action: "query",
      format: "json",
      prop: "pageimages",
      piprop: "thumbnail",
      pithumbsize: "1000",
      titles: artistName,
      redirects: "1",
      origin: "*",
    }).toString();

    const response = await fetch(url.toString(), { signal });

    if (!response.ok) return "";

    const data = await response.json();
    const pages = data?.query?.pages || {};
    const page = Object.values(pages)[0];

    return page?.thumbnail?.source || "";
  } catch (error) {
    if (error.name !== "AbortError") {
      console.warn("Artist image unavailable:", artistName);
    }

    return "";
  }
}

function shuffleItems(items) {
  const shuffled = [...items];

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [
      shuffled[swapIndex],
      shuffled[index],
    ];
  }

  return shuffled;
}

export default function Home() {
  const [s, setS] = useState(0);
  const [tab, setTab] = useState("All");
  const [apiTracks, setApiTracks] = useState([]);
  const [trendingTracks, setTrendingTracks] = useState([]);
  const [trendingLoading, setTrendingLoading] = useState(true);
  const [apiAlbums, setApiAlbums] = useState([]);
  const [apiPlaylists, setApiPlaylists] = useState(playlists);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");
  const [artistImages, setArtistImages] = useState({});
  const [bannerSlides, setBannerSlides] = useState([]);

  const { play } = usePlayer();
  const { recent } = useLibrary();

  // Trending is a separate JioSaavn editorial feed; Audius remains the search provider.
  useEffect(() => {
    const controller = new AbortController();
    async function loadTrending() {
      try {
        setTrendingLoading(true);
        const response = await fetch(apiUrl("/api/trending/songs?limit=100"), {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!response.ok) throw new Error(`Trending API returned ${response.status}`);
        const data = await response.json();
        const list = Array.isArray(data) ? data : data.results || data.songs || [];
        const blocked = ["ringtone", "mashup", "mash up", "nonstop", "non-stop", "dj remix", "karaoke", "dialogue"];
        const normalized = list.map((song, index) => ({
          id: `jiosaavn-${song.id ?? index}`,
          provider: "jiosaavn",
          title: song.title || "Unknown title",
          artistName: song.artist || "Unknown artist",
          albumName: song.album || "Unknown album",
          artwork: song.artworkUrl || "",
          audioSrc: song.audioSrc || "",
          previewUrl: "",
          duration: Math.round((song.durationMs || 0) / 1000),
          externalUrl: song.externalUrl || "",
        })).filter((song) => song.audioSrc && song.artwork && !blocked.some((term) => song.title.toLowerCase().includes(term)));
        const unique = [...new Map(normalized.map((song) => [song.id, song])).values()];
        // Rotate the first row on each fresh request while keeping the complete trending pool.
        for (let i = unique.length - 1; i > 0; i -= 1) {
          const j = Math.floor(Math.random() * (i + 1));
          [unique[i], unique[j]] = [unique[j], unique[i]];
        }
        if (!controller.signal.aborted) setTrendingTracks(unique);
      } catch (error) {
        if (error.name !== "AbortError") console.warn("JioSaavn trending feed unavailable:", error);
      } finally {
        if (!controller.signal.aborted) setTrendingLoading(false);
      }
    }
    loadTrending();
    return () => controller.abort();
  }, []);

  // Keep the banner at a maximum of five slides both before and after
  // the API response, so the indicator count does not jump from 10 to 5.
  const slides = (
    bannerSlides.length
      ? bannerSlides
      : ARTISTS.slice(0, 5).map((artist) => ({
          title: artist.name,
          sub: `Discover songs by ${artist.name}`,
          artist: artist.name,
          hue: artist.hue,
          song: null,
        }))
  ).slice(0, 5);

  const safeIndex = s % slides.length;
  const sl = slides[safeIndex];

  // Resolve album artwork through SANGEET's configured music providers.
  // The album cards retain their local metadata; provider results are used only
  // as artwork sources and never replace playable track IDs or stream URLs.
  useEffect(() => {
    const controller = new AbortController();

    async function loadAlbumArtwork() {
      const terms = [
        "latest Hindi film soundtrack album",
        "popular English music album",
        "Arijit Singh album",
        "Taylor Swift album",
        "The Weeknd album",
        "Imagine Dragons album",
      ];

      const batches = await Promise.all(
        terms.map(async (term) => {
          try {
            const response = await fetch(
              apiUrl(`/api/music/search?q=${encodeURIComponent(term)}&limit=30`),
              { signal: controller.signal },
            );
            if (!response.ok) return [];
            const payload = await response.json();
            return Array.isArray(payload) ? payload : [];
          } catch (error) {
            if (error.name !== "AbortError") console.warn("Album discovery failed:", error);
            return [];
          }
        }),
      );

      const seen = new Set();
      const realAlbums = [];
      for (const song of batches.flat()) {
        const albumId = String(song.albumId || "").trim();
        const name = String(song.album || song.albumName || "").trim();
        const artwork = song.artworkUrl || song.artwork || "";
        if (song.provider !== "jiosaavn" || !albumId || !name || !artwork || seen.has(albumId)) continue;
        seen.add(albumId);
        realAlbums.push({
          id: `jiosaavn-${albumId}`,
          provider: "jiosaavn",
          name,
          artistName: song.artist || song.artistName || "Various Artists",
          artwork,
          image: artwork,
        });
      }

      if (!controller.signal.aborted) setApiAlbums(realAlbums);
    }

    loadAlbumArtwork();
    return () => controller.abort();
  }, []);

  // Load Made for You artwork from SANGEET's music providers.
  useEffect(() => {
    const controller = new AbortController();

    async function loadMixArtwork() {
      const results = await Promise.all(
        playlists.map(async (playlist) => {
          const artwork = await fetchMixArtwork(playlist, controller.signal);
          return artwork
            ? { ...playlist, artwork, image: artwork, coverUrl: artwork }
            : playlist;
        }),
      );

      if (!controller.signal.aborted) setApiPlaylists(results);
    }

    loadMixArtwork();
    return () => controller.abort();
  }, []);

  // Fetch songs for selected artists. Playable audio URLs are supplied by the selected music provider.
  useEffect(() => {
    const controller = new AbortController();

    async function loadArtistSongs() {
      try {
        setLoading(true);
        setApiError("");

        const shuffledArtists = [...ARTISTS].sort(() => Math.random() - 0.5);

        const selectedArtists = shuffledArtists.slice(0, 5);

        const results = await Promise.all(
          selectedArtists.map(async (artist) => {
            const response = await fetch(
              apiUrl(`/api/music/search?q=${encodeURIComponent(artist.name)}&limit=15`),
              { signal: controller.signal },
            );

            if (!response.ok) return { artist, songs: [] };

            const data = await response.json();

            const list = Array.isArray(data)
              ? data
              : data.results || data.tracks || data.songs || [];

            const songs = list
              .map(normalizeSong)
              .filter(isAllowedSong)
              .filter((song) => song.provider.toLowerCase().includes("audius"))
              .filter((song) => Boolean(song.audioSrc))
              .filter(
                (song) =>
                  song.artistName
                    .toLowerCase()
                    .includes(artist.name.toLowerCase()) ||
                  song.title.toLowerCase().includes(artist.name.toLowerCase()),
              );

            return { artist, songs };
          }),
        );

        if (controller.signal.aborted) return;

        const allSongs = results.flatMap((result) => result.songs);
        setApiTracks(allSongs);

        const dynamicSlides = results
          .filter((result) => result.songs.length > 0)
          .map((result) => {
            const song = result.songs[0];

            return {
              title: result.artist.name,
              sub: song.title,
              artist: result.artist.name,
              hue: result.artist.hue,
              song,
            };
          });

        setBannerSlides(dynamicSlides);
        setS(0);
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Artist songs loading failed:", error);
          setApiError("Artist songs could not be loaded.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadArtistSongs();

    return () => controller.abort();
  }, []);

  // Fetch artist portraits independently from song thumbnails.
  useEffect(() => {
    const controller = new AbortController();

    async function loadArtistImages() {
      const names = [...new Set(slides.map((slide) => slide.artist))];

      const missing = names.filter(
        (name) => !Object.prototype.hasOwnProperty.call(artistImages, name),
      );

      if (!missing.length) return;

      const results = await Promise.all(
        missing.map(async (name) => [
          name,
          await fetchArtistImage(name, controller.signal),
        ]),
      );

      if (controller.signal.aborted) return;

      setArtistImages((previous) => {
        const updated = { ...previous };

        for (const [name, image] of results) {
          updated[name] = image || "";
        }

        return updated;
      });
    }

    loadArtistImages();

    return () => controller.abort();
  }, [bannerSlides]);

  // Auto-rotate slides.
  useEffect(() => {
    if (slides.length <= 1) return undefined;

    const timer = setInterval(() => {
      setS((current) => (current + 1) % slides.length);
    }, 7000);

    return () => clearInterval(timer);
  }, [slides.length]);

  // Recent history can contain legacy IDs or full saved song objects.
  // Keep full Audius metadata so it still displays after the app is reopened.
  const recentTracks = recent
    .map((item) => (typeof item === "string" ? byId(item) : item))
    .filter((item) => item && item.id);
  const show = (...names) => tab === "All" || names.includes(tab);

  const playPlaylist = (playlist) => {
    const list = playlist.trackIds.map(byId).filter(Boolean);
    if (list.length) play(list[0], list);
  };

  const playApiSong = (song) => {
    if (!song) return;

    if (song.audioSrc) {
      play(song, apiTracks);
    } else if (song.externalUrl) {
      window.open(song.externalUrl, "_blank", "noopener,noreferrer");
    }
  };

  const playAlbum = (album) => {
    // Album cards navigate to the album page; do not play local sample tracks.
    window.location.assign(`/albums/${album.id}`);
  };

  const playBanner = () => {
    if (sl.song) {
      playApiSong(sl.song);
      return;
    }

    const song = apiTracks.find(
      (item) =>
        item.artistName.toLowerCase().includes(sl.artist.toLowerCase()) &&
        (item.audioSrc || item.externalUrl),
    );

    if (song) {
      playApiSong(song);
      return;
    }

    // Do not play bundled demo/sample audio when a provider result is unavailable.
  };

  const bannerArtistImage = artistImages[sl.artist] || "";

  return (
    <div>
      {/* Mobile tabs */}
      <div className="noscroll mb-4 flex gap-2 overflow-x-auto md:hidden">
        {tabs.map((item) => (
          <button
            key={item}
            onClick={() => setTab(item)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-sm ${
              tab === item ? "bg-peach text-black" : "text-mute"
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      {tab === "Podcasts" && (
        <Empty
          title="No podcasts in this demo"
          text="Browse music, playlists and albums instead."
        />
      )}

      {/* Artist banner */}
      {tab !== "Podcasts" && (
        <section
          className="relative isolate mb-8 h-[280px] overflow-hidden rounded-2xl sm:h-[300px] lg:h-[320px]"
          style={{
            background:
              "linear-gradient(110deg, #321720 0%, #4b2638 58%, #17131b 100%)",
          }}
        >
          {/* Right-side artist photo */}
          <div className="absolute inset-y-0 right-0 w-[40%] overflow-hidden bg-[#17131b] sm:w-[43%] lg:w-[45%]">
            {bannerArtistImage ? (
              <img
                key={sl.artist}
                src={bannerArtistImage}
                alt={sl.artist}
                className="h-full w-full object-contain object-center"
                loading="eager"
                onError={(event) => {
                  event.currentTarget.style.display = "none";
                }}
              />
            ) : (
              <div
                className="h-full w-full"
                style={{
                  background: `linear-gradient(145deg, hsl(${sl.hue} 45% 32%), #17131b)`,
                }}
              />
            )}

            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#321720] via-[#321720]/10 to-transparent" />
          </div>

          {/* Left-side content */}
          <div className="relative z-10 flex h-full w-[65%] flex-col justify-center px-7 sm:w-[58%] sm:px-10 lg:px-12">
            <span className="mb-3 w-fit rounded-full border border-white/20 bg-black/30 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-orange-100">
              SANGEET • ARTIST SPOTLIGHT
            </span>

            <h1 className="line-clamp-2 break-words text-2xl font-bold leading-tight tracking-tight text-white sm:text-3xl lg:text-4xl">
              {sl.title}
            </h1>

            <p className="mt-3 line-clamp-2 max-w-xs text-sm text-white/85 sm:text-base">
              {sl.sub}
            </p>

            <p className="mt-2 truncate text-xs font-medium text-orange-100/90">
              Artist: {sl.artist}
            </p>

            <button
              onClick={playBanner}
              className="mt-4 flex w-fit items-center gap-2 rounded-full bg-peach px-6 py-3 text-sm font-semibold text-black transition hover:scale-105 hover:bg-orange-200"
            >
              <Play size={17} fill="currentColor" />
              Play Now
            </button>
          </div>

          {/* Previous */}
          <button
            aria-label="Previous artist"
            onClick={() =>
              setS((current) => (current + slides.length - 1) % slides.length)
            }
            className="absolute left-3 top-1/2 z-20 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-black/70 text-white transition hover:bg-black"
          >
            <ChevronLeft size={19} />
          </button>

          {/* Next */}
          <button
            aria-label="Next artist"
            onClick={() => setS((current) => (current + 1) % slides.length)}
            className="absolute right-3 top-1/2 z-20 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-black/70 text-white transition hover:bg-black"
          >
            <ChevronRight size={19} />
          </button>

          {/* Slide dots */}
          <div className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 gap-2">
            {slides.map((_, index) => (
              <button
                key={index}
                aria-label={`Show artist ${index + 1}`}
                onClick={() => setS(index)}
                className={`h-1.5 rounded-full transition-all ${
                  index === safeIndex
                    ? "w-6 bg-white"
                    : "w-1.5 bg-white/50 hover:bg-white/80"
                }`}
              />
            ))}
          </div>
        </section>
      )}

      {/* Trending Now - independent JioSaavn trending feed */}
      {show("Music", "Playlists") && (
        <Section title="Trending Now" to="/trending">
          {trendingLoading ? (
            <p className="py-6 text-sm text-mute">Loading current trending songs...</p>
          ) : trendingTracks.length ? (
            <Row>
              {trendingTracks.slice(0, 6).map((song) => (
                <Card
                  key={song.id}
                  img={song.artwork}
                  title={song.title}
                  sub={song.artistName}
                  onPlay={() => play(song, trendingTracks)}
                />
              ))}
            </Row>
          ) : (
            <Empty title="Trending songs unavailable" text="Please refresh or try again later." />
          )}
        </Section>
      )}

      {/* Popular Albums */}
      {show("Albums") && (
        <Section title="Popular Albums" to="/albums">
          <Row>
            {apiAlbums.slice(0, 6).map((album) => (
              <Card
                key={album.id}
                to={"/albums/" + album.id}
                img={getAlbumArtwork(album)}
                title={album.name}
                sub={album.artistName}
                onPlay={() => playAlbum(album)}
              />
            ))}
          </Row>
        </Section>
      )}

      {/* Made for You */}
      {show("Playlists", "Music") && (
        <Section title="Made for You" to="/playlists">
          <Row cols="md:grid-cols-5">
            {apiPlaylists.slice(5).map((playlist) => (
              <Card
                key={playlist.id}
                to={"/playlists/" + playlist.id}
                img={getPlaylistArtwork(playlist)}
                title={playlist.name}
                sub="Mix"
                onPlay={() => playPlaylist(playlist)}
              />
            ))}
          </Row>
        </Section>
      )}

      {/* Recently Played */}
      {show("Music") && (
        <Section title="Recently Played" to="/recently-played">
          {recentTracks.length ? (
            <Row>
              {recentTracks.slice(0, 6).map((track) => (
                <Card
                  key={`${track.provider || "local"}-${track.id}`}
                  to={track.albumId ? "/albums/" + track.albumId : undefined}
                  img={track.artwork || track.artworkUrl || "/sangeet-logo.png"}
                  title={track.title}
                  sub={track.artistName}
                  onPlay={() => play(track, recentTracks)}
                />
              ))}
            </Row>
          ) : (
            <Empty
              title="Nothing played yet"
              text="Tracks you play will show up here."
            />
          )}
        </Section>
      )}

      {/* New Releases */}
      {show("Music") && (
        <Section title="New Releases" to="/albums">
          {apiTracks.length ? (
            <Row>
              {apiTracks.slice(6, 12).map((song, index) => (
                <Card
                  key={`${song.id}-${index}`}
                  img={song.artwork}
                  title={song.title}
                  sub={song.artistName}
                  onPlay={() => playApiSong(song)}
                />
              ))}
            </Row>
          ) : (
            <Row>
              {apiAlbums.slice(0, 6).map((album) => (
                <Card
                  key={album.id}
                  to={"/albums/" + album.id}
                  img={getAlbumArtwork(album)}
                  title={album.name}
                  sub={album.artistName}
                  onPlay={() => playAlbum(album)}
                />
              ))}
            </Row>
          )}
        </Section>
      )}
    </div>
  );
}
