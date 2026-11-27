import { useMemo, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { Plus } from "lucide-react";
import { albums, art, artists, byId, playlists } from "../data/music";
import { useLibrary } from "../context/Library";
import { Card, Empty, TrackRow } from "../components/ui";

const TABS = ["All", "Playlists", "Artists", "Albums", "Downloads"];
const GRID = "grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5";

export default function Library() {
  const { mine = [], downloads = [], liked = [], recent = [] } = useLibrary();

  const outletContext = useOutletContext() || {};
  const openCreate = outletContext.openCreate;

  const [tab, setTab] = useState("All");
  const [sort, setSort] = useState("Recently Added");
  const [artworkMap] = useState({});


  const isVisible = (name) => tab === "All" || tab === name;

  const sortItems = (items) => {
    const result = [...items];

    if (sort === "Alphabetical") {
      result.sort((a, b) =>
        String(a.name || "").localeCompare(String(b.name || "")),
      );
    }

    return result;
  };

  const visiblePlaylists = useMemo(() => {
    const combined = [
      ...mine,
      ...playlists
        .slice(0, 4)
        .filter((item) => !mine.some((personal) => personal.id === item.id)),
    ];

    return sortItems(combined);
  }, [mine, sort]);

  const visibleArtists = useMemo(() => sortItems(artists).slice(0, 5), [sort]);
  const visibleAlbums = useMemo(() => sortItems(albums).slice(0, 5), [sort]);

  const downloadedTracks = useMemo(
    () => downloads
      .map((item) => (typeof item === "string" ? byId(item) : item))
      .filter((song) => song && song.id),
    [downloads],
  );

  const recentlyPlayedTracks = useMemo(
    () =>
      recent
        .map((item) => (typeof item === "string" ? byId(item) : item))
        .filter(Boolean),
    [recent],
  );

  const artistArtwork = (artist) =>
    artworkMap[`artist:${artist.name}`] ||
    artist.image ||
    artist.artwork ||
    art(artist.hue);
  const albumArtwork = (album) =>
    artworkMap[`album:${album.name}`] ||
    album.artwork ||
    album.image ||
    art(album.hue);
  const playlistArtwork = (playlist) =>
    playlist.artwork ||
    artworkMap[`playlist:${playlist.name}`] ||
    art(playlist.hue || 0);

  return (
    <div className="mt-2">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Your Library</h1>

        <button
          type="button"
          onClick={() => {
            if (typeof openCreate === "function") openCreate();
          }}
          className="flex items-center gap-1 rounded-full bg-peach px-4 py-2 text-sm font-medium text-black"
        >
          <Plus size={16} />
          Create
        </button>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {TABS.map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => setTab(name)}
            className={`rounded-full px-4 py-1.5 text-sm ${
              tab === name ? "bg-peach text-black" : "bg-card text-mute"
            }`}
          >
            {name}
          </button>
        ))}

        <select
          aria-label="Sort library"
          value={sort}
          onChange={(event) => setSort(event.target.value)}
          className="ml-auto rounded-lg border border-line bg-panel px-2 py-1.5 text-sm text-mute"
        >
          {["Recently Added", "Recently Played", "Alphabetical"].map(
            (option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ),
          )}
        </select>
      </div>

      {isVisible("Playlists") && (
        <div className={`${GRID} mt-5`}>
          <Link
            to="/liked-songs"
            className="flex aspect-square items-end rounded-xl bg-gradient-to-br from-orange to-[#3a2e27] p-3 font-semibold"
          >
            Liked Songs · {liked.length}
          </Link>

          {visiblePlaylists.map((playlist) => (
            <Card
              key={playlist.id}
              to={`/playlists/${playlist.id}`}
              img={playlistArtwork(playlist)}
              title={playlist.name}
              sub={playlist.user ? "Yours" : "Playlist"}
            />
          ))}

          {visiblePlaylists.length === 0 && (
            <Empty
              title="No playlists yet"
              text="Create a playlist to start building your collection."
            />
          )}
        </div>
      )}

      {isVisible("Artists") && (
        <div className={`${GRID} mt-5`}>
          {visibleArtists.map((artist) => (
            <Card
              key={artist.id}
              round
              to={`/artists/${artist.id}`}
              img={artistArtwork(artist)}
              title={artist.name}
            />
          ))}
        </div>
      )}

      {isVisible("Albums") && (
        <div className={`${GRID} mt-5`}>
          {visibleAlbums.map((album) => (
            <Card
              key={album.id}
              to={`/albums/${album.id}`}
              img={albumArtwork(album)}
              title={album.name}
              sub={album.artistName}
            />
          ))}
        </div>
      )}

      {isVisible("Downloads") && (
        <div className="mt-5">
          {downloadedTracks.length > 0 ? (
            downloadedTracks.map((song, index) => (
              <TrackRow
                key={song.id}
                t={song}
                n={index + 1}
                list={downloadedTracks}
              />
            ))
          ) : (
            <Empty
              title="No downloads yet"
              text="Use the download icon on any track."
            />
          )}
        </div>
      )}

      {tab === "All" && recentlyPlayedTracks.length > 0 && (
        <section className="mt-7">
          <h2 className="mb-3 text-lg font-semibold">Recently Played</h2>
          <div>
            {recentlyPlayedTracks.slice(0, 5).map((song, index) => (
              <TrackRow
                key={`${song.id}-${index}`}
                t={song}
                n={index + 1}
                list={recentlyPlayedTracks}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
