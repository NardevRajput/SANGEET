import { Link } from "react-router-dom";
import { Download, Heart, Play } from "lucide-react";
import { fmt } from "../lib/store";
import { useLibrary } from "../context/Library";
import { usePlayer } from "../context/Player";

export function Section({ title, to, children }) {
  return (
    <section className="mt-7">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold">{title}</h2>

        {to && (
          <Link to={to} className="text-sm text-peach hover:underline">
            See All
          </Link>
        )}
      </div>

      {children}
    </section>
  );
}

export const Row = ({ children, cols = "md:grid-cols-6" }) => (
  <div
    className={`flex gap-3 overflow-x-auto noscroll md:grid ${cols} md:overflow-visible`}
  >
    {children}
  </div>
);

export function Card({ to, img, title, sub, onPlay, round }) {
  return (
    <Link to={to} className="group block w-36 shrink-0 md:w-auto">
      <div
        className={`relative aspect-square overflow-hidden ${
          round ? "rounded-full" : "rounded-xl"
        } bg-card`}
      >
        <img
          src={img}
          alt={title || ""}
          loading="lazy"
          onError={(event) => {
            event.currentTarget.onerror = null;
            event.currentTarget.src = "/sangeet-logo.png";
          }}
          className="h-full w-full object-cover transition group-hover:scale-105"
        />

        {onPlay && (
          <button
            type="button"
            aria-label={`Play ${title}`}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onPlay();
            }}
            className="absolute bottom-2 right-2 grid h-10 w-10 translate-y-2 place-items-center rounded-full bg-peach text-black opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100"
          >
            <Play size={18} fill="currentColor" />
          </button>
        )}
      </div>

      <div
        className={`mt-2 truncate text-sm font-medium ${
          round ? "text-center" : ""
        }`}
      >
        {title}
      </div>

      {sub && (
        <div
          className={`truncate text-xs text-mute ${round ? "text-center" : ""}`}
        >
          {sub}
        </div>
      )}
    </Link>
  );
}

export function TrackRow({ t, list, n, onRemove }) {
  const { liked, toggleLike, mine, addToPlaylist, downloads, toggleDownload } =
    useLibrary();

  const { play, track, playing } = usePlayer();

  const isPlaying = track?.id === t.id;
  const isLiked = liked.includes(t.id);
  const isDownloaded = downloads.includes(t.id);

  return (
    <div
      className={`flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-card ${
        isPlaying ? "bg-card" : ""
      }`}
    >
      <button
        type="button"
        onClick={() => play(t, list)}
        aria-label={`Play ${t.title}`}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        <span className="w-5 text-center text-xs text-mute">{n}</span>

        <img
          src={t.artwork || "/sangeet-logo.png"}
          onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = "/sangeet-logo.png"; }}
          alt=""
          loading="lazy"
          className="h-10 w-10 rounded-md object-cover"
        />

        <span className="min-w-0">
          <span
            className={`block truncate text-sm ${
              isPlaying && playing ? "text-peach" : ""
            }`}
          >
            {t.title}
          </span>

          <span className="block truncate text-xs text-mute">
            {t.artistName}
          </span>
        </span>
      </button>

      {mine.length > 0 && (
        <select
          aria-label={`Add ${t.title} to playlist`}
          value=""
          onChange={(e) => {
            const playlistId = e.target.value;

            if (playlistId) {
              addToPlaylist(playlistId, t);
            }

            e.target.value = "";
          }}
          className="hidden w-24 rounded border border-line bg-panel py-1 text-xs text-mute sm:block"
        >
          <option value="">Add to…</option>

          {mine.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      )}

      <button
        type="button"
        aria-label={isDownloaded ? "Remove download" : "Download"}
        title={isDownloaded ? "Remove download" : "Download"}
        onClick={() => toggleDownload(t)}
        className={isDownloaded ? "text-peach" : "text-mute hover:text-white"}
      >
        <Download size={16} />
      </button>

      <button
        type="button"
        aria-label={isLiked ? "Unlike song" : "Like song"}
        title={isLiked ? "Unlike song" : "Like song"}
        onClick={() => toggleLike(t)}
        className={isLiked ? "text-peach" : "text-mute hover:text-white"}
      >
        <Heart size={16} fill={isLiked ? "currentColor" : "none"} />
      </button>

      {onRemove && (
        <button
          type="button"
          onClick={() => onRemove(t.id)}
          className="text-xs text-mute hover:text-white"
        >
          Remove
        </button>
      )}

      <span className="w-10 text-right text-xs text-mute">
        {fmt(t.duration)}
      </span>
    </div>
  );
}

export const Empty = ({ title, text }) => (
  <div className="rounded-2xl border border-line bg-panel p-10 text-center">
    <div className="font-medium">{title}</div>

    <p className="mt-1 text-sm text-mute">{text}</p>
  </div>
);
