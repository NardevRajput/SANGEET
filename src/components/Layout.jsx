import { useEffect, useState } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useNavigate,
  useLocation,
} from "react-router-dom";

import {
  AudioLines,
  Bell,
  Clock,
  Disc3,
  Download,
  Heart,
  Home,
  Library,
  ListMusic,
  Maximize2,
  Pause,
  Play,
  Plus,
  Repeat,
  Repeat1,
  Search,
  Shapes,
  Shuffle,
  SkipBack,
  SkipForward,
  User,
  ChevronDown,
} from "lucide-react";

import { useAuth } from "../context/Auth";
import { useLibrary } from "../context/Library";
import { usePlayer } from "../context/Player";
import { useLS, fmt } from "../lib/store";
import { art } from "../data/music";

const main = [
  ["/", "Home", Home],
  ["/search", "Search", Search],
  ["/library", "Library", Library],
];

const cats = [
  ["/albums", "Albums", Disc3],
  ["/artists", "Artists", User],
  ["/playlists", "Playlists", ListMusic],
  ["/genres", "Genres", Shapes],
];

const lib = [
  ["/downloads", "Downloads", Download],
  ["/liked-songs", "Liked Songs", Heart],
  ["/recently-played", "Recently Played", Clock],
];

const Logo = () => (
  <Link to="/" className="flex items-center gap-2 text-xl font-semibold">
    <AudioLines className="text-peach" size={22} />
    Sangeet
  </Link>
);

const Item = ([to, label, Icon]) => (
  <NavLink
    key={to}
    to={to}
    end={to === "/"}
    className={({ isActive }) =>
      `flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${
        isActive
          ? "bg-[#3a2e27] text-white"
          : "text-mute hover:bg-card hover:text-white"
      }`
    }
  >
    {({ isActive }) => (
      <>
        <Icon size={18} className={isActive ? "text-peach" : ""} />
        {label}
      </>
    )}
  </NavLink>
);

function CreateModal({ onClose }) {
  const { createPlaylist } = useLibrary();
  const nav = useNavigate();

  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [err, setErr] = useState("");

  const submit = (e) => {
    e.preventDefault();

    if (!name.trim()) {
      return setErr("Give your playlist a name.");
    }

    const p = createPlaylist(name.trim(), desc.trim());

    onClose();
    nav("/playlists/" + p.id);
  };

  return (
    <div
      className="fixed inset-0 z-[60] grid place-items-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
    >
      <form
        onSubmit={submit}
        className="w-full max-w-sm rounded-2xl border border-line bg-panel p-5"
      >
        <h2 className="text-lg font-semibold">Create playlist</h2>

        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Playlist name"
          className="mt-4 w-full rounded-lg bg-card border border-line px-3 py-2 text-sm"
        />

        {err && <p className="mt-1 text-xs text-red-400">{err}</p>}

        <textarea
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
          placeholder="Description (optional)"
          rows={3}
          className="mt-3 w-full rounded-lg bg-card border border-line px-3 py-2 text-sm"
        />

        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full px-4 py-2 text-sm text-mute hover:text-white"
          >
            Cancel
          </button>

          <button className="rounded-full bg-peach px-4 py-2 text-sm font-medium text-black">
            Create playlist
          </button>
        </div>
      </form>
    </div>
  );
}

function Sidebar({ onCreate }) {
  return (
    <aside className="hidden md:flex w-56 shrink-0 flex-col border-r border-line bg-side px-3 pt-5 pb-24">
      <div className="px-3 mb-5">
        <Logo />
      </div>

      <nav className="flex flex-col gap-1">{main.map(Item)}</nav>

      <div className="mt-5 mb-1 px-3 text-xs text-mute">For You</div>

      <nav className="flex flex-col gap-1">{cats.map(Item)}</nav>

      <div className="my-4 border-t border-line" />

      <nav className="flex flex-col gap-1">{lib.map(Item)}</nav>

      <button
        onClick={onCreate}
        className="mt-auto flex items-center gap-3 rounded-lg bg-card px-3 py-2.5 text-sm text-mute hover:text-white"
      >
        <Plus size={18} />
        Create Playlist
      </button>
    </aside>
  );
}

const NOTES = [
  {
    id: 1,
    t: "New music recommendations are ready in Made for You.",
  },
  {
    id: 2,
    t: "Sunset Sessions was added to Albums.",
  },
  {
    id: 3,
    t: "Your Daily Mix was refreshed.",
  },
];

function TopBar() {
  const nav = useNavigate();
  const { user, logout } = useAuth();
  const { addSearch } = useLibrary();
  const location = useLocation();

  const [q, setQ] = useState(() => new URLSearchParams(location.search).get("q") || "");

  useEffect(() => {
    setQ(new URLSearchParams(location.search).get("q") || "");
  }, [location.search]);
  const [panel, setPanel] = useState(null);
  const [read, setRead] = useLS("notif-read", []);

  const unread = NOTES.filter((n) => !read.includes(n.id)).length;

  const submit = (e) => {
    e.preventDefault();
    addSearch(q);
    nav("/search?q=" + encodeURIComponent(q));
  };

  return (
    <header className="relative flex flex-wrap items-center gap-3 px-4 py-3 md:px-6 md:py-4">
      <div className="md:hidden">
        <Logo />
      </div>

      <form
        onSubmit={submit}
        className="order-3 md:order-none w-full md:w-auto md:flex-1 md:max-w-md"
      >
        <label className="flex items-center gap-2 rounded-full bg-card px-4 py-2.5 text-sm text-mute">
          <button aria-label="Search" type="submit">
            <Search size={16} />
          </button>

          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search songs, artists, albums..."
            className="w-full bg-transparent text-white outline-none placeholder:text-mute"
          />
        </label>
      </form>

      <div className="ml-auto flex items-center gap-3">
        <button
          aria-label="Notifications"
          onClick={() => setPanel(panel === "n" ? null : "n")}
          className="relative text-mute hover:text-white"
        >
          <Bell size={20} />

          {unread > 0 && (
            <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-peach" />
          )}
        </button>

        <button
          aria-label="Account menu"
          onClick={() => setPanel(panel === "u" ? null : "u")}
          className="grid h-9 w-9 place-items-center overflow-hidden rounded-full"
        >
          {user?.profileImageUrl ? (
            <img
              src={user.profileImageUrl}
              alt={`${user.name || "User"} profile`}
              className="h-full w-full object-cover"
              onError={(event) => {
                event.currentTarget.style.display = "none";
              }}
            />
          ) : (
            <span className="grid h-full w-full place-items-center rounded-full bg-peach text-sm font-semibold text-black">
              {(user?.name || user?.email || "U").trim().charAt(0).toUpperCase()}
            </span>
          )}
        </button>
      </div>

      {panel === "n" && (
        <div className="absolute right-4 top-14 z-40 w-72 rounded-xl border border-line bg-panel p-3 text-sm">
          {NOTES.map((n) => (
            <p
              key={n.id}
              className={`py-1.5 ${read.includes(n.id) ? "text-mute" : ""}`}
            >
              {n.t}
            </p>
          ))}

          <button
            onClick={() => setRead(NOTES.map((n) => n.id))}
            className="mt-1 text-xs text-peach"
          >
            Mark all as read
          </button>
        </div>
      )}

      {panel === "u" && (
        <div
          className="absolute right-4 top-14 z-40 w-48 rounded-xl border border-line bg-panel p-1 text-sm"
          onClick={() => setPanel(null)}
        >
          <div className="px-3 py-2 text-xs text-mute truncate">
            {user?.name}
          </div>

          <Link
            to="/profile"
            className="block rounded-lg px-3 py-2 hover:bg-card"
          >
            My Profile
          </Link>

          <Link
            to="/playlists"
            className="block rounded-lg px-3 py-2 hover:bg-card"
          >
            My Playlists
          </Link>

          <button
            onClick={() => {
              logout();
              nav("/login");
            }}
            className="block w-full rounded-lg px-3 py-2 text-left hover:bg-card"
          >
            Log Out
          </button>
        </div>
      )}
    </header>
  );
}

function Controls({ big }) {
  const p = usePlayer();

  return (
    <div className="flex items-center gap-5">
      <button
        aria-label="Shuffle"
        onClick={() => p.setShuffle(!p.shuffle)}
        className={p.shuffle ? "text-peach" : "text-mute"}
      >
        <Shuffle size={18} />
      </button>

      <button aria-label="Previous" onClick={p.prev}>
        <SkipBack size={20} fill="currentColor" />
      </button>

      <button
        aria-label={p.playing ? "Pause" : "Play"}
        onClick={p.toggle}
        className={`grid place-items-center rounded-full bg-white text-black ${
          big ? "h-16 w-16" : "h-11 w-11"
        }`}
      >
        {p.playing ? (
          <Pause fill="currentColor" size={big ? 26 : 20} />
        ) : (
          <Play fill="currentColor" size={big ? 26 : 20} />
        )}
      </button>

      <button aria-label="Next" onClick={() => p.next()}>
        <SkipForward size={20} fill="currentColor" />
      </button>

      <button
        aria-label="Repeat"
        onClick={() =>
          p.setRepeat(
            p.repeat === "off" ? "all" : p.repeat === "all" ? "one" : "off",
          )
        }
        className={p.repeat !== "off" ? "text-peach" : "text-mute"}
      >
        {p.repeat === "one" ? <Repeat1 size={18} /> : <Repeat size={18} />}
      </button>
    </div>
  );
}

const Seek = () => {
  const p = usePlayer();

  return (
    <div className="flex w-full items-center gap-2 text-xs text-mute">
      <span className="w-9 text-right">{fmt(p.time)}</span>

      <input
        aria-label="Seek"
        type="range"
        min="0"
        max={p.dur || 0}
        step="0.1"
        value={Math.min(p.time, p.dur || 0)}
        onChange={(e) => p.seek(+e.target.value)}
        className="flex-1"
      />

      <span className="w-9">{fmt(p.dur)}</span>
    </div>
  );
};

function Player() {
  const p = usePlayer();
  const { liked, toggleLike } = useLibrary();
  const t = p.track;

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 hidden h-20 items-center gap-4 border-t border-line bg-panel px-5 md:flex">
      <div
        className="flex w-1/4 min-w-0 items-center gap-3"
        role={t ? "button" : undefined}
        tabIndex={t ? 0 : undefined}
        onClick={() => t && p.setExpanded(true)}
        onKeyDown={(event) => {
          if (t && (event.key === "Enter" || event.key === " ")) {
            event.preventDefault();
            p.setExpanded(true);
          }
        }}
        title={t ? "Open full-screen player" : undefined}
        style={{ cursor: t ? "pointer" : "default" }}
      >
        {t ? (
          <>
            <img
              src={t.artwork}
              alt=""
              className="h-14 w-14 rounded-md object-cover"
            />

            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium">{t.title}</div>
              <div className="truncate text-xs text-mute">{t.artistName}</div>
            </div>

            <button
              aria-label="Like"
              onClick={(event) => {
                event.stopPropagation();
                toggleLike(t);
              }}
              className={liked.includes(String(t.id)) ? "text-peach" : "text-mute"}
            >
              <Heart
                size={18}
                fill={liked.includes(String(t.id)) ? "currentColor" : "none"}
              />
            </button>
          </>
        ) : (
          <span className="text-sm text-mute">
            Pick a track to start listening
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col items-center gap-1">
        <Controls />

        {p.error ? (
          <span className="text-xs text-orange">{p.error}</span>
        ) : (
          <div className="w-full max-w-xl">
            <Seek />
          </div>
        )}
      </div>

      <div className="flex w-1/4 items-center justify-end gap-3">
        <button
          aria-label="Expand player"
          onClick={() => p.setExpanded(true)}
          className="text-mute hover:text-white"
        >
          <Maximize2 size={18} />
        </button>
      </div>
    </div>
  );
}

function NowPlaying() {
  const p = usePlayer();
  const { liked, toggleLike } = useLibrary();
  const t = p.track;

  useEffect(() => {
    if (!p.expanded || !t) return undefined;

    // Keep a dedicated history entry while the full-screen player is open.
    // Android hardware Back pops this entry and collapses the player instead
    // of leaving the current route.
    const marker = { ...(window.history.state || {}), sangeetNowPlaying: true };
    window.history.pushState(marker, "", window.location.href);

    const onPopState = () => p.setExpanded(false);
    window.addEventListener("popstate", onPopState);

    return () => window.removeEventListener("popstate", onPopState);
  }, [p.expanded, t?.id]);

  if (!p.expanded || !t) return null;

  const closePlayer = () => {
    if (window.history.state?.sangeetNowPlaying) {
      window.history.back();
    } else {
      p.setExpanded(false);
    }
  };

  const isLiked = liked.includes(String(t.id));

  return (
    <div className="fixed inset-0 z-[80] flex min-h-0 flex-col items-center overflow-y-auto bg-bg px-5 py-5 md:px-10 md:py-8">
      <div className="flex w-full max-w-5xl items-center justify-between">
        <button
          aria-label="Close full-screen player"
          onClick={closePlayer}
          className="rounded-full p-2 text-mute transition hover:bg-card hover:text-white"
        >
          <ChevronDown size={30} />
        </button>
        <span className="text-xs font-semibold uppercase tracking-[0.22em] text-mute">
          Now Playing
        </span>
        <span className="w-10" />
      </div>

      <div className="my-auto grid w-full max-w-5xl grid-cols-1 items-center gap-8 py-8 md:grid-cols-2 md:gap-14">
        <div className="mx-auto w-full max-w-[min(72vw,420px)]">
          <img
            src={t.artwork}
            alt={`${t.title} artwork`}
            className="aspect-square w-full rounded-2xl object-cover shadow-2xl"
          />
        </div>

        <div className="mx-auto flex w-full max-w-xl flex-col justify-center">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h1 className="break-words text-2xl font-bold leading-tight md:text-4xl">
                {t.title}
              </h1>
              <p className="mt-2 text-base text-mute md:text-lg">
                {t.artistName || t.artist || "Unknown artist"}
              </p>
              {t.albumName && (
                <p className="mt-1 text-sm text-mute">{t.albumName}</p>
              )}
            </div>

            <button
              aria-label={isLiked ? "Remove from Liked Songs" : "Add to Liked Songs"}
              onClick={() => toggleLike(t)}
              className={`shrink-0 rounded-full p-2 transition hover:bg-card ${
                isLiked ? "text-peach" : "text-mute hover:text-white"
              }`}
            >
              <Heart size={27} fill={isLiked ? "currentColor" : "none"} />
            </button>
          </div>

          <div className="mt-9">
            <Seek />
          </div>

          <div className="mt-7 flex justify-center md:justify-start">
            <Controls big />
          </div>

          {p.error && (
            <p className="mt-5 text-sm text-orange" role="status">
              {p.error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function Mini() {
  const p = usePlayer();
  const t = p.track;

  if (!t) return null;

  return (
    <div
      className="fixed inset-x-2 z-30 flex items-center gap-3 rounded-xl border border-line bg-card p-2 md:hidden"
      style={{
        bottom: "calc(60px + env(safe-area-inset-bottom))",
      }}
    >
      <button
        onClick={() => p.setExpanded(true)}
        aria-label="Open Now Playing"
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        <img
          src={t.artwork}
          alt=""
          className="h-10 w-10 rounded-md object-cover"
        />

        <span className="min-w-0">
          <span className="block truncate text-sm">{t.title}</span>

          <span className="block truncate text-xs text-mute">
            {t.artistName}
          </span>
        </span>
      </button>

      <button
        aria-label={p.playing ? "Pause" : "Play"}
        onClick={p.toggle}
        className="grid h-9 w-9 place-items-center rounded-full bg-white text-black"
      >
        {p.playing ? (
          <Pause size={16} fill="currentColor" />
        ) : (
          <Play size={16} fill="currentColor" />
        )}
      </button>
    </div>
  );
}

const mobile = [
  ["/", "Home", Home],
  ["/search", "Search", Search],
  ["/library", "Library", Library],
  ["/downloads", "Downloads", Download],
  ["/profile", "Profile", User],
];

const MobileNav = () => (
  <nav
    className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-side md:hidden"
    style={{
      paddingBottom: "env(safe-area-inset-bottom)",
    }}
  >
    {mobile.map(([to, label, Icon]) => (
      <NavLink
        key={to}
        to={to}
        end={to === "/"}
        className={({ isActive }) =>
          `flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] ${
            isActive ? "text-peach" : "text-mute"
          }`
        }
      >
        <Icon size={20} />
        {label}
      </NavLink>
    ))}
  </nav>
);

export default function Layout() {
  const [modal, setModal] = useState(false);
  const { toast } = useLibrary();
  const location = useLocation();

  // Sirf Profile route par search bar aur player hide honge.
  const isProfilePage = location.pathname.replace(/\/+$/, "") === "/profile";

  return (
    <div className="flex h-full bg-bg">
      <Sidebar onCreate={() => setModal(true)} />

      <div className="flex min-w-0 flex-1 flex-col">
        {!isProfilePage && <TopBar />}

        <main
          className={`flex-1 overflow-y-auto px-4 md:px-6 ${
            isProfilePage ? "pb-8" : "pb-44 md:pb-28"
          }`}
        >
          <Outlet
            context={{
              openCreate: () => setModal(true),
            }}
          />
        </main>
      </div>

      {!isProfilePage && (
        <>
          <Player />
          <Mini />
          <NowPlaying />
        </>
      )}

      <MobileNav />

      {modal && <CreateModal onClose={() => setModal(false)} />}

      {toast && (
        <div
          role="status"
          className="fixed left-1/2 top-4 z-[70] -translate-x-1/2 rounded-full bg-peach px-4 py-2 text-sm font-medium text-black"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
