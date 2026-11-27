import { Play, Shuffle } from "lucide-react";
import { byId } from "../data/music";
import { useLibrary } from "../context/Library";
import { usePlayer } from "../context/Player";
import { Empty, TrackRow } from "../components/ui";

const META = {
  liked: ["Liked Songs", "Songs you like will stay in your library."],
  recent: ["Recently Played", "Play something to build your history."],
  downloads: ["Downloads", "Songs saved to your Downloads list appear here."],
};

function resolveSavedSong(item) {
  if (item && typeof item === "object") return item;
  return byId(String(item));
}

export default function TrackListPage({ kind }) {
  const lib = useLibrary();
  const { play } = usePlayer();

  const source =
    kind === "liked"
      ? (lib.likedSongs?.length ? lib.likedSongs : lib.liked)
      : kind === "recent"
        ? lib.recent
        : lib.downloads;

  const list = (source || []).map(resolveSavedSong).filter((song) => song?.id);

  return (
    <div className="mt-2">
      <h1 className="text-2xl font-semibold">{META[kind][0]}</h1>
      <p className="text-sm text-mute">{list.length} tracks</p>
      <div className="mt-4 flex gap-2">
        <button disabled={!list.length} onClick={() => play(list[0], list)} className="flex items-center gap-2 rounded-full bg-peach px-5 py-2 text-sm font-medium text-black disabled:opacity-40"><Play size={16} fill="currentColor" />Play All</button>
        <button disabled={!list.length} onClick={() => { const shuffled = [...list].sort(() => Math.random() - 0.5); play(shuffled[0], shuffled); }} className="flex items-center gap-2 rounded-full border border-line px-5 py-2 text-sm disabled:opacity-40"><Shuffle size={16} />Shuffle</button>
        {kind === "recent" && list.length > 0 && <button onClick={lib.clearRecent} className="px-3 text-sm text-mute">Clear history</button>}
      </div>
      <div className="mt-5">
        {list.length
          ? list.map((song, index) => <TrackRow key={`${song.provider || "local"}:${song.id}`} t={song} n={index + 1} list={list} />)
          : <Empty title={`No ${META[kind][0].toLowerCase()} yet`} text={META[kind][1]} />}
      </div>
    </div>
  );
}
