import {
  usePlaybackTime,
  usePlayerConfig,
  usePlayerDispatch,
} from "@/hooks/usePlayer";
import { usePlayerActions } from "@/hooks/usePlayerActions";
import { memo, useEffect, useRef } from "react";
import CanvasCompositor from "./CanvasCompositor";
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

  // Use refs for values that change frequently so the keydown handler
  // doesn't need to be re-registered every frame.
  const currentTimeRef = useRef(time.currentTime);
  const durationRef = useRef(time.duration);
  currentTimeRef.current = time.currentTime;
  durationRef.current = time.duration;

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
          seek(Math.max(0, currentTimeRef.current - 5));
          break;
        case "ArrowRight":
          e.preventDefault();
          seek(Math.min(durationRef.current, currentTimeRef.current + 5));
          break;
      }
    };

    globalThis.addEventListener("keydown", handleKeyDown);
    return () => globalThis.removeEventListener("keydown", handleKeyDown);
  }, [togglePlay, seek]);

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
        <h1 className="text-[15px] font-semibold tracking-tight text-slate-900">
          Canvas Video Player
        </h1>
        <div className="flex items-center gap-4">
          <span className="text-[11px] font-medium tracking-wide text-slate-500 uppercase hidden sm:inline">
            Space to play/pause · ←→ to seek · Click word to jump
          </span>
          <button
            onClick={() => dispatch({ type: "RESET" })}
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
      <div className="flex items-center justify-center min-h-0 overflow-hidden bg-white rounded-2xl border border-blue-100 shadow-[0_4px_24px_rgba(59,130,246,0.03)] p-6 relative group">
        <div className="w-full h-full flex items-center justify-center">
          <CanvasCompositor />
        </div>
      </div>

      {/* Controls */}
      <div>
        <PlaybackControls />
      </div>
    </div>
  );
}

export default memo(PlayerLayout);
