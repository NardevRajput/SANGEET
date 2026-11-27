import { apiUrl } from "../lib/api";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { albums, artists, art, genres, playlists } from "../data/music";
import { useLibrary } from "../context/Library";
import { Card } from "../components/ui";

const GRID = "grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5";

const ALBUM_CATEGORIES = [
  { label: "All", term: "bollywood hindi film soundtrack" },
  { label: "Bollywood", term: "Bollywood Hindi film soundtrack" },
  { label: "Romantic", term: "Hindi romantic songs album" },
  { label: "Pop", term: "pop music album" },
  { label: "Rock", term: "rock music album" },
  { label: "Classical", term: "classical music album" },
  { label: "Hip-Hop", term: "hip hop album" },
  { label: "Indie", term: "indie music album" },
  { label: "Devotional", term: "Indian devotional music album" },
  { label: "Workout", term: "workout music album" },
];

const ALBUM_QUERIES = [
  "Bollywood Hindi film soundtrack",
  "Hindi romantic songs album",
  "Arijit Singh album",
  "Shreya Ghoshal album",
  "Pritam soundtrack",
  "Hindi pop music album",
  "rock music album",
  "classical music album",
  "hip hop album",
  "indie music album",
  "Indian devotional music album",
  "lofi chill beats album",
];

const STATIC_ARTIST_TERMS = {
  "Arijit Singh": "Arijit Singh singer",
  "Shreya Ghoshal": "Shreya Ghoshal singer",
  Pritam: "Pritam music composer",
  "Darshan Raval": "Darshan Raval singer",
  "Neha Kakkar": "Neha Kakkar singer",
};

async function searchMusic(term, limit = 50) {
  const response = await fetch(
    apiUrl(`/api/music/search?q=${encodeURIComponent(term)}&limit=${limit}`),
  );
  if (!response.ok) throw new Error(`SANGEET music search failed (${response.status}).`);
  const data = await response.json();
  return Array.isArray(data) ? data : [];
}

function artworkFromSong(song) {
  return song?.artworkUrl || song?.artwork || song?.coverUrl || song?.imageUrl || "";
}

export default function Collection({ kind }) {
  const { mine = [] } = useLibrary();
  const [filter, setFilter] = useState("");
  const [category, setCategory] = useState("All");
  const [remoteAlbums, setRemoteAlbums] = useState([]);
  const [remoteArtists, setRemoteArtists] = useState([]);
  const [loadingAlbums, setLoadingAlbums] = useState(false);
  const [albumError, setAlbumError] = useState("");

  const match = (name = "") =>
    String(name).toLowerCase().includes(filter.trim().toLowerCase());

  useEffect(() => {
    if (kind !== "albums") return;

    let cancelled = false;
    const loadAlbums = async () => {
      setLoadingAlbums(true);
      setAlbumError("");

      try {
        const terms =
          category === "All"
            ? ALBUM_QUERIES.slice(0, 5)
            : [ALBUM_CATEGORIES.find((item) => item.label === category)?.term || category];

        const batches = await Promise.all(
          terms.map(async (term) => {
            try {
              const songs = await searchMusic(term, 50);
              return songs.filter((song) =>
                String(song.provider || "").toLowerCase() === "jiosaavn",
              );
            } catch {
              return [];
            }
          }),
        );

        const seen = new Set();
        const result = [];
        for (const song of batches.flat()) {
          const albumId = String(song.albumId || "").trim();
          const title = String(song.album || song.albumName || "").trim();
          const artistName = String(song.artist || song.artistName || "Unknown artist").trim();
          const artwork = artworkFromSong(song);
          if (!albumId || !title || !artwork) continue;

          const key = albumId;
          if (seen.has(key)) continue;
          seen.add(key);
          result.push({
            id: `jiosaavn-${albumId}`,
            albumId,
            name: title,
            artistName,
            artwork,
            hue: (result.length * 41 + 25) % 360,
            provider: "jiosaavn",
          });
        }

        if (!cancelled) {
          setRemoteAlbums(result);
          setAlbumError(result.length ? "" : "No albums were returned by the music providers. Try another category.");
        }
      } catch (error) {
        if (!cancelled) {
          setRemoteAlbums([]);
          setAlbumError(error.message || "Could not load albums from SANGEET music providers.");
        }
      } finally {
        if (!cancelled) setLoadingAlbums(false);
      }
    };

    loadAlbums();
    return () => {
      cancelled = true;
    };
  }, [kind, category]);

  useEffect(() => {
    if (kind !== "artists") return;

    let cancelled = false;
    const loadArtists = async () => {
      const featuredNames = [
        "Arijit Singh",
        "Shreya Ghoshal",
        "Pritam",
        "A. R. Rahman",
        "Sonu Nigam",
        "Neha Kakkar",
        "Jubin Nautiyal",
        "Diljit Dosanjh",
        "Ed Sheeran",
        "The Weeknd",
        "Taylor Swift",
        "Imagine Dragons",
      ];

      const results = await Promise.all(
        featuredNames.map(async (name) => {
          try {
            const songs = await searchMusic(name, 30);
            const match = songs.find((song) => {
              const artistName = String(song.artist || song.artistName || "").toLowerCase();
              return song.provider === "jiosaavn" &&
                song.artistId &&
                artistName.includes(name.toLowerCase());
            }) || songs.find((song) => song.provider === "jiosaavn" && song.artistId);

            if (!match?.artistId) return null;

            return {
              id: `jiosaavn-${match.artistId}`,
              artistId: String(match.artistId),
              name: match.artist || match.artistName || name,
              image: artworkFromSong(match),
              provider: "jiosaavn",
            };
          } catch {
            return null;
          }
        }),
      );

      const unique = [...new Map(
        results.filter(Boolean).map((artist) => [artist.artistId, artist]),
      ).values()];

      if (!cancelled) setRemoteArtists(unique);
    };

    loadArtists();
    return () => {
      cancelled = true;
    };
  }, [kind]);

  const visiblePlaylists = useMemo(
    () => [...mine, ...playlists].filter((playlist) => match(playlist.name)),
    [mine, filter],
  );

  const visibleArtists = useMemo(
    () => artists.filter((artist) => match(artist.name)),
    [filter],
  );

  const visibleLocalAlbums = useMemo(
    () => albums.filter((album) => match(album.name)),
    [filter],
  );

  const localAlbumArtwork = (album) => {
    const localName = String(album.name || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
    const localArtist = String(album.artistName || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();

    const match =
      remoteAlbums.find((candidate) => {
        const remoteName = String(candidate.name || "")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, " ")
          .trim();
        const remoteArtist = String(candidate.artistName || "")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, " ")
          .trim();
        return (
          remoteName === localName &&
          (!localArtist ||
            remoteArtist.includes(localArtist) ||
            localArtist.includes(remoteArtist))
        );
      }) ||
      remoteAlbums.find((candidate) => {
        const remoteName = String(candidate.name || "")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, " ")
          .trim();
        return remoteName === localName;
      });

    return match?.artwork || album.artwork || album.image || art(album.hue);
  };

  const visibleRemoteAlbums = useMemo(
    () =>
      remoteAlbums.filter(
        (album) => match(album.name) || match(album.artistName),
      ),
    [remoteAlbums, filter],
  );

  return (
    <div>
      <h1 className="mt-2 text-2xl font-semibold capitalize">{kind}</h1>

      {(kind === "artists" || kind === "albums" || kind === "playlists") && (
        <input
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          placeholder={`Filter ${kind}`}
          className="mt-3 w-full max-w-xs rounded-full bg-card px-4 py-2 text-sm"
        />
      )}

      {kind === "albums" && (
        <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
          {ALBUM_CATEGORIES.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => setCategory(item.label)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-sm transition ${
                category === item.label
                  ? "bg-peach text-black"
                  : "bg-card text-mute hover:text-white"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      {kind === "albums" && loadingAlbums && (
        <p className="mt-4 text-sm text-mute">
          Loading albums from SANGEET music providers…
        </p>
      )}

      {kind === "albums" && albumError && (
        <p className="mt-4 rounded-xl border border-line bg-card p-3 text-sm text-mute">
          {albumError}
        </p>
      )}

      <div className={`${GRID} mt-5`}>
        {kind === "playlists" &&
          visiblePlaylists.map((playlist) => (
            <Card
              key={playlist.id}
              to={"/playlists/" + playlist.id}
              img={playlist.artwork || art(playlist.hue)}
              title={playlist.name}
              sub={`${playlist.trackIds?.length || 0} tracks`}
            />
          ))}

        {kind === "artists" &&
          remoteArtists
            .filter((artist) => match(artist.name))
            .map((artist) => (
              <Card
                key={artist.id}
                round
                to={`/artists/${artist.id}?name=${encodeURIComponent(artist.name)}`}
                img={artist.image || "/sangeet-logo.png"}
                title={artist.name}
                sub="Artist"
              />
            ))}



        {kind === "albums" &&
          visibleRemoteAlbums.map((album) => (
            <Card
              key={album.id}
              to={"/albums/" + album.id}
              img={album.artwork}
              title={album.name}
              sub={album.artistName}
            />
          ))}

        {kind === "genres" &&
          genres.map((genre) => (
            <Link
              key={genre.id}
              to={"/search?q=" + encodeURIComponent(genre.name)}
              className="flex aspect-[4/3] items-end rounded-xl p-3 font-semibold"
              style={{
                backgroundImage: `linear-gradient(to top, rgba(0,0,0,.6), transparent), url("${art(genre.hue)}")`,
                backgroundSize: "cover",
              }}
            >
              {genre.name}
            </Link>
          ))}
      </div>
    </div>
  );
}
