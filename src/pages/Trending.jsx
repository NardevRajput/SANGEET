import { apiUrl } from "../lib/api";
import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Play, Shuffle, AudioLines } from "lucide-react";
import { usePlayer } from "../context/Player";
import { Card, Empty, Row } from "../components/ui";

const blockedTerms = ["ringtone", "mashup", "mash up", "nonstop", "non-stop", "dj remix", "karaoke", "instrumental version", "dialogue"];

function normalizeSong(song, index) {
  const provider = String(song.provider || "jiosaavn").toLowerCase();
  return {
    id: `${provider}-${song.id || index}`,
    provider,
    sourceId: String(song.id || index),
    title: song.title || "Unknown title",
    artistName: song.artist || song.artistName || "Unknown artist",
    albumName: song.album || song.albumName || "Unknown album",
    artwork: song.artworkUrl || song.artwork || "",
    audioSrc: song.audioSrc || song.streamUrl || "",
    previewUrl: song.previewUrl || "",
    duration: Math.round((song.durationMs || song.duration || 0) / (song.durationMs ? 1000 : 1)),
    externalUrl: song.externalUrl || "",
  };
}
function isValidSong(song) {
  const title = String(song.title || "").toLowerCase();
  return Boolean(song.audioSrc) && title && !blockedTerms.some((term) => title.includes(term));
}
function BrandLoader() {
  return (
    <div className="flex min-h-64 flex-col items-center justify-center gap-4 rounded-2xl border border-line bg-panel p-8" role="status" aria-live="polite">
      <div className="relative grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-orange to-[#713344] shadow-lg">
        <AudioLines size={27} className="text-white animate-pulse" />
        <span className="absolute -inset-1 rounded-full border border-peach/50 animate-ping" />
      </div>
      <div className="flex h-5 items-end gap-1" aria-hidden="true">
        {[0,1,2,3,4,5,6].map((n) => <span key={n} className="w-1 rounded-full bg-peach animate-bounce" style={{height: `${8 + (n % 3) * 5}px`, animationDelay: `${n * 90}ms`}} />)}
      </div>
      <p className="text-sm text-mute">Finding trending songs...</p>
    </div>
  );
}
export default function Trending() {
  const [songs, setSongs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { play } = usePlayer();

  const loadTrending = useCallback(async () => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    setSongs([]);
    try {
      let response = await fetch(apiUrl("/api/trending/songs?limit=60"), { signal: controller.signal, cache: "no-store" });
      let data = response.ok ? await response.json() : [];
      let normalized = (Array.isArray(data) ? data : data.results || data.songs || []).map(normalizeSong).filter(isValidSong);

      // If editorial JioSaavn discovery is temporarily empty, use Audius provider's own chart.
      if (!normalized.length) {
        response = await fetch(apiUrl("/api/music/trending?limit=40"), { signal: controller.signal, cache: "no-store" });
        if (response.ok) {
          data = await response.json();
          normalized = (Array.isArray(data) ? data : []).map(normalizeSong).filter(isValidSong);
        }
      }
      const unique = [...new Map(normalized.map((song) => [`${song.provider}:${song.sourceId}`, song])).values()];
      setSongs(unique);
      if (!unique.length) setError("Trending charts are temporarily unavailable. Please try again shortly.");
    } catch (err) {
      if (err.name !== "AbortError") setError("Could not connect to music services. Check your internet connection and try again.");
    } finally {
      setLoading(false);
    }
    return () => controller.abort();
  }, []);

  useEffect(() => { loadTrending(); }, [loadTrending]);
  const playSong = (song) => play(song, songs);
  const shuffleAndPlay = () => {
    if (!songs.length) return;
    const shuffled = [...songs].sort(() => Math.random() - 0.5);
    play(shuffled[0], shuffled);
  };

  return (
    <main className="mt-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-peach">SANGEET charts</p>
          <h1 className="mt-1 text-3xl font-bold">Trending Now</h1>
          <p className="mt-1 text-sm text-mute">Popular songs · {songs.length} tracks</p>
        </div>
        <button type="button" onClick={loadTrending} className="flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm"><RefreshCw size={16} />Refresh</button>
      </div>
      <div className="mt-5 flex gap-2">
        <button type="button" disabled={!songs.length} onClick={shuffleAndPlay} className="flex items-center gap-2 rounded-full bg-peach px-5 py-2 text-sm font-medium text-black disabled:opacity-40"><Shuffle size={16} />Shuffle Play</button>
      </div>
      {loading ? <div className="mt-6"><BrandLoader /></div> : songs.length ? (
        <div className="mt-6"><Row>{songs.map((song, index) => <Card key={song.id} img={song.artwork} title={song.title} sub={song.artistName} onPlay={() => playSong(song)} />)}</Row></div>
      ) : <div className="mt-6"><Empty title="Trending songs unavailable" text={error || "No playable tracks were returned by the music providers."} /><button onClick={loadTrending} className="mt-4 rounded-full bg-peach px-5 py-2 text-sm text-black">Try again</button></div>}
    </main>
  );
}
