import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useLS } from "../lib/store";
import { useLibrary } from "./Library";

const Ctx = createContext(null);

export const usePlayer = () => useContext(Ctx);

export function PlayerProvider({ children }) {
  const { addRecent } = useLibrary();
  const el = useRef(null);

  if (!el.current) {
    el.current = new Audio();
    el.current.preload = "metadata";
  }

  const [queue, setQueue] = useState([]);
  const [idx, setIdx] = useState(-1);
  const [token, setToken] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(0);

  const [volume, setVolume] = useLS("volume", 0.8);
  const [shuffle, setShuffle] = useLS("shuffle", false);
  const [repeat, setRepeat] = useLS("repeat", "off");

  const [expanded, setExpanded] = useState(false);
  const [error, setError] = useState("");

  const track = queue[idx];
  const st = useRef({});
  st.current = { queue, idx, shuffle, repeat };

  const go = (i) => {
    if (i < 0 || i >= st.current.queue.length) return;

    setIdx(i);
    setToken((current) => current + 1);
  };

  const play = (t, list = [t]) => {
    if (!t) return;

    const q = list?.length ? list : [t];
    const foundIndex = q.findIndex(
      (item) =>
        item.id === t.id &&
        (item.provider || "local") === (t.provider || "local"),
    );

    setQueue(q);
    setIdx(foundIndex >= 0 ? foundIndex : 0);
    setToken((current) => current + 1);
    setError("");
  };

  const next = (auto = false) => {
    const {
      queue: currentQueue,
      idx: currentIndex,
      shuffle: isShuffle,
      repeat: repeatMode,
    } = st.current;

    if (!currentQueue.length) return;

    if (auto && repeatMode === "one") {
      go(currentIndex);
      return;
    }

    if (isShuffle && currentQueue.length > 1) {
      let nextIndex;

      do {
        nextIndex = Math.floor(Math.random() * currentQueue.length);
      } while (nextIndex === currentIndex);

      go(nextIndex);
      return;
    }

    if (currentIndex + 1 < currentQueue.length) {
      go(currentIndex + 1);
      return;
    }

    if (repeatMode === "all" || !auto) {
      go(0);
      return;
    }

    setPlaying(false);
  };

  const prev = () => {
    const audio = el.current;
    const { idx: currentIndex, repeat: repeatMode, queue: currentQueue } = st.current;

    if (audio.currentTime > 3) {
      audio.currentTime = 0;
      setTime(0);
    } else if (currentIndex > 0) {
      go(currentIndex - 1);
    } else if (repeatMode === "all" && currentQueue.length) {
      go(currentQueue.length - 1);
    }
  };

  const toggle = () => {
    if (!track) return;

    const audio = el.current;
    const audioUrl = track.audioSrc || track.previewUrl;

    if (!audioUrl) {
      setError("No playable audio stream is available for this song.");
      return;
    }

    if (audio.paused) {
      audio.play().catch(() => {
        setPlaying(false);
        setError("Playback could not start. Please try again.");
      });
    } else {
      audio.pause();
    }
  };

  const seek = (value) => {
    const audio = el.current;

    if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;

    const target = Math.max(0, Math.min(Number(value) || 0, audio.duration));

    audio.currentTime = target;
    setTime(target);
  };

  // Load the selected track. The player uses the complete audioSrc returned
  // by the music provider; it does not convert preview clips into full tracks.
  useEffect(() => {
    if (!track) return undefined;

    const audio = el.current;
    const audioUrl = track.audioSrc || track.previewUrl;

    audio.pause();
    audio.removeAttribute("src");
    audio.load();

    setPlaying(false);
    setError("");
    setTime(0);
    setDur(0);

    if (!audioUrl) {
      setError("No playable audio stream is available for this song.");
      return undefined;
    }

    audio.src = audioUrl;
    audio.load();

    // Save the complete track object so provider metadata is retained.
    addRecent(track);

    audio.play().catch(() => {
      // Autoplay may be blocked by the browser. The user can start playback
      // with the play button; this is not necessarily a broken audio URL.
      setPlaying(false);
      setError("Press play to start this song.");
    });

    return () => {
      audio.pause();
    };
  }, [track?.id, track?.provider, track?.audioSrc, track?.previewUrl, token]);

  // Keep player state synchronized with the native HTMLAudioElement.
  useEffect(() => {
    const audio = el.current;

    const onTimeUpdate = () => {
      setTime(Number.isFinite(audio.currentTime) ? audio.currentTime : 0);
    };

    const updateDuration = () => {
      // Use the media element's actual duration, not the provider's estimate.
      // Infinity/NaN means the browser has not reported a seekable duration.
      setDur(
        Number.isFinite(audio.duration) && audio.duration > 0
          ? audio.duration
          : 0,
      );
    };

    const onPlay = () => {
      setPlaying(true);
      setError("");
    };

    const onPause = () => setPlaying(false);

    const onEnded = () => {
      setPlaying(false);
      next(true);
    };

    const onWaiting = () => {
      // Waiting is a buffering state, not a playback failure.
      setPlaying(false);
    };

    const onPlaying = () => {
      setPlaying(true);
      setError("");
    };

    const onError = () => {
      setPlaying(false);

      const mediaError = audio.error;
      if (mediaError?.code === MediaError.MEDIA_ERR_ABORTED) {
        return;
      }

      if (mediaError?.code === MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED) {
        setError("This audio stream is unavailable or not supported.");
        return;
      }

      setError("This audio stream could not be loaded. Try another track.");
    };

    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("loadedmetadata", updateDuration);
    audio.addEventListener("durationchange", updateDuration);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("playing", onPlaying);
    audio.addEventListener("waiting", onWaiting);
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("error", onError);

    return () => {
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("loadedmetadata", updateDuration);
      audio.removeEventListener("durationchange", updateDuration);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("playing", onPlaying);
      audio.removeEventListener("waiting", onWaiting);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("error", onError);
    };
    // next() reads the latest queue/index/repeat values through st.current.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    el.current.volume = Math.max(0, Math.min(1, Number(volume) || 0));
  }, [volume]);

  // Publish track metadata and media transport actions to Android lock-screen controls.
  // Keep action handlers registered while a track is selected; playback time updates
  // are handled separately so controls are not repeatedly unregistered/re-registered.
  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;

    const session = navigator.mediaSession;
    if (!track) {
      session.metadata = null;
      session.playbackState = "none";
      return;
    }

    const artwork = track.artwork || "";
    const artworkEntries = artwork
      ? [
          { src: artwork, sizes: "96x96" },
          { src: artwork, sizes: "256x256" },
          { src: artwork, sizes: "512x512" },
        ]
      : [];

    try {
      session.metadata = new window.MediaMetadata({
        title: track.title || "Unknown track",
        artist: track.artistName || track.artist || "Unknown artist",
        album: track.albumName || "SANGEET",
        artwork: artworkEntries,
      });
    } catch (error) {
      console.warn("SANGEET media metadata unavailable", error);
    }

    const actions = {
      play: () => el.current.play().catch(() => setPlaying(false)),
      pause: () => el.current.pause(),
      previoustrack: () => prev(),
      nexttrack: () => next(),
      seekbackward: (details) => {
        const amount = details?.seekOffset || 10;
        seek(Math.max(0, el.current.currentTime - amount));
      },
      seekforward: (details) => {
        const amount = details?.seekOffset || 10;
        seek(Math.min(el.current.duration || 0, el.current.currentTime + amount));
      },
      seekto: (details) => {
        if (Number.isFinite(details?.seekTime)) seek(details.seekTime);
      },
    };

    Object.entries(actions).forEach(([action, handler]) => {
      try { session.setActionHandler(action, handler); } catch { /* unsupported action */ }
    });

    return () => {
      Object.keys(actions).forEach((action) => {
        try { session.setActionHandler(action, null); } catch { /* ignore */ }
      });
    };
  }, [track?.id, track?.title, track?.artistName, track?.artwork, track?.albumName]);

  useEffect(() => {
    if (typeof navigator !== "undefined" && "mediaSession" in navigator) {
      navigator.mediaSession.playbackState = !track ? "none" : playing ? "playing" : "paused";
    }
  }, [track, playing]);

  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    const session = navigator.mediaSession;
    if (Number.isFinite(dur) && dur > 0 && typeof session.setPositionState === "function") {
      try {
        session.setPositionState({
          duration: dur,
          playbackRate: el.current.playbackRate || 1,
          position: Math.min(time, dur),
        });
      } catch { /* WebView may reject transient position updates */ }
    }
  }, [time, dur]);

  useEffect(() => {
    return () => {
      el.current.pause();
      el.current.removeAttribute("src");
      el.current.load();
    };
  }, []);

  return (
    <Ctx.Provider
      value={{
        track,
        queue,
        idx,
        playing,
        time,
        dur,
        volume,
        setVolume,
        shuffle,
        setShuffle,
        repeat,
        setRepeat,
        expanded,
        setExpanded,
        error,
        play,
        next,
        prev,
        toggle,
        seek,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}
