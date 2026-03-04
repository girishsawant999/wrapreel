import {
  usePlaybackTime,
  usePlayerConfig,
  usePlayerDispatch,
} from "@/hooks/usePlayer";
import { usePlayerActions } from "@/hooks/usePlayerActions";
import clsx from "clsx";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import Brand from "./Brand";
import CanvasCompositor from "./CanvasCompositor";
import EditableTitle from "./EditableTitle";
import PlaybackControls from "./PlaybackControls";
import TranscriptSidebar from "./TranscriptSidebar";

const GRID_STYLE = {
  gridTemplateColumns: "minmax(280px, 1fr) 3fr",
  gridTemplateRows: "auto 1fr auto",
  gap: "24px",
} as const;

function PlayerLayout() {
  const config = usePlayerConfig();
  const { dispatch } = usePlayerDispatch();
  const time = usePlaybackTime();
  const { togglePlay, seek } = usePlayerActions();

  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const handleReset = useCallback(() => {
    dispatch({ type: "RESET" });
  }, [dispatch]);

  const toggleFullscreen = useCallback(() => {
    if (!canvasContainerRef.current) return;
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      canvasContainerRef.current.requestFullscreen();
    }
  }, []);

  // Sync isFullscreen state with browser fullscreen events
  useEffect(() => {
    const handleFSChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handleFSChange);
    return () => document.removeEventListener("fullscreenchange", handleFSChange);
  }, []);

  // Use refs for values that change frequently so the keydown handler
  // doesn't need to be re-registered every frame.
  const currentTimeRef = useRef(time.currentTime);
  const durationRef = useRef(time.duration);
  currentTimeRef.current = time.currentTime;
  durationRef.current = time.duration;

  // ── Smooth-seek state (refs to avoid re-registering listeners) ────────

  /** 1 = forward, -1 = backward, 0 = idle */
  const seekDirRef = useRef<-1 | 0 | 1>(0);
  const rafIdRef = useRef<number>(0);
  const lastFrameRef = useRef<number>(0);
  const wasPlayingRef = useRef(false);

  /** Pixels-per-second scrub speed (accelerates the longer the key is held) */
  const SEEK_SPEED = 5; // seconds of video per real-time second

  const startSmoothSeek = useCallback(
    (direction: -1 | 1) => {
      if (seekDirRef.current === direction) return; // already scrubbing this way
      seekDirRef.current = direction;
      lastFrameRef.current = performance.now();

      // pause playback while scrubbing
      const video = config.videoUrl ? document.querySelector("video") : null;
      if (video && !video.paused) {
        wasPlayingRef.current = true;
        video.pause();
      }

      const tick = (now: number) => {
        if (seekDirRef.current === 0) return;
        const dt = (now - lastFrameRef.current) / 1000; // seconds elapsed
        lastFrameRef.current = now;
        const delta = direction * SEEK_SPEED * dt;
        const next = Math.max(
          0,
          Math.min(durationRef.current, currentTimeRef.current + delta),
        );
        seek(next);
        rafIdRef.current = requestAnimationFrame(tick);
      };

      rafIdRef.current = requestAnimationFrame(tick);
    },
    [seek, config.videoUrl],
  );

  const stopSmoothSeek = useCallback(() => {
    if (seekDirRef.current === 0) return;
    seekDirRef.current = 0;
    cancelAnimationFrame(rafIdRef.current);

    // resume playback if it was playing before the scrub
    if (wasPlayingRef.current) {
      wasPlayingRef.current = false;
      const video = document.querySelector("video");
      if (video) video.play();
    }
  }, []);

  // ── Keyboard shortcuts ──────────────────────────────────────────────────

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      )
        return;

      switch (e.code) {
        case "Space":
          e.preventDefault();
          togglePlay();
          break;
        case "ArrowLeft":
          e.preventDefault();
          startSmoothSeek(-1);
          break;
        case "ArrowRight":
          e.preventDefault();
          startSmoothSeek(1);
          break;
        case "KeyF":
          e.preventDefault();
          toggleFullscreen();
          break;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === "ArrowLeft" || e.code === "ArrowRight") {
        stopSmoothSeek();
      }
    };

    globalThis.addEventListener("keydown", handleKeyDown);
    globalThis.addEventListener("keyup", handleKeyUp);
    return () => {
      globalThis.removeEventListener("keydown", handleKeyDown);
      globalThis.removeEventListener("keyup", handleKeyUp);
      cancelAnimationFrame(rafIdRef.current);
    };
  }, [togglePlay, startSmoothSeek, stopSmoothSeek, toggleFullscreen]);

  // ── Auto-skip logic ─────────────────────────────────────────────────────

  useEffect(() => {
    const { currentTime } = time;
    const { skippedRegions } = config;

    if (skippedRegions.length > 0) {
      const regionToSkip = skippedRegions.find(
        (region) => currentTime >= region.start && currentTime < region.end,
      );
      if (regionToSkip) seek(regionToSkip.end);
    }
  }, [time.currentTime, config.skippedRegions, seek]);

  return (
    <div
      className="h-screen bg-slate-50 grid p-4 sm:p-6 lg:p-8 text-slate-800"
      style={GRID_STYLE}
    >
      {/* Header */}
      <header className="col-span-2 flex items-center justify-between px-6 py-4 bg-white rounded-2xl border border-blue-100 shadow-[0_4px_24px_rgba(59,130,246,0.03)]">
        <div className="flex items-center gap-4">
          <Brand size="sm" />
          <span className="text-slate-200">|</span>
          <EditableTitle />
        </div>
        <div className="flex items-center gap-4">
          <span className="text-[11px] font-medium tracking-wide text-slate-400 uppercase hidden sm:inline">
            Space to play/pause · Hold ←→ to scrub · F for fullscreen
          </span>
          <button
            onClick={handleReset}
            className="text-xs font-medium text-slate-400 hover:text-red-500 transition-colors cursor-pointer flex items-center gap-1.5 bg-slate-100 hover:bg-red-50 px-2.5 py-1.5 rounded-md"
          >
            ✕ Reset
          </button>
        </div>
      </header>

      {/* Sidebar */}
      <aside className="row-span-2 bg-white rounded-2xl border border-blue-100 shadow-[0_4px_24px_rgba(59,130,246,0.03)] min-h-0 overflow-hidden flex flex-col">
        <TranscriptSidebar />
      </aside>

      {/* Canvas */}
      <div
        ref={canvasContainerRef}
        className={clsx(
          "flex items-center justify-center min-h-0 overflow-hidden relative group",
          isFullscreen
            ? "bg-black p-0"
            : "bg-white rounded-2xl border border-blue-100 shadow-[0_4px_24px_rgba(59,130,246,0.03)] p-6",
        )}
      >
        <div className="w-full h-full flex items-center justify-center">
          <CanvasCompositor />
        </div>
      </div>

      {/* Controls */}
      <div>
        <PlaybackControls
          canvasContainerRef={canvasContainerRef}
          isFullscreen={isFullscreen}
        />
      </div>
    </div>
  );
}

export default memo(PlayerLayout);
