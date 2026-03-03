import { useEffect } from "react";
import { usePlayer } from "../hooks/usePlayer";
import { usePlayerActions } from "../hooks/usePlayerActions";
import CanvasCompositor from "./CanvasCompositor";
import PlaybackControls from "./PlaybackControls";
import TranscriptSidebar from "./TranscriptSidebar";

export default function PlayerLayout() {
  const { state, dispatch } = usePlayer();
  const { togglePlay, seek } = usePlayerActions();

  // ── Keyboard shortcuts ──────────────────────────────────────────────────

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is typing in an input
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
          seek(Math.max(0, state.playback.currentTime - 5));
          break;
        case "ArrowRight":
          e.preventDefault();
          seek(
            Math.min(state.playback.duration, state.playback.currentTime + 5),
          );
          break;
      }
    };

    globalThis.addEventListener("keydown", handleKeyDown);
    return () => globalThis.removeEventListener("keydown", handleKeyDown);
  }, [togglePlay, seek, state.playback.currentTime, state.playback.duration]);

  return (
    <div
      className="h-screen bg-slate-100 grid p-6"
      style={{
        gridTemplateColumns: "minmax(260px, 1fr) 3fr",
        gridTemplateRows: "auto 1fr auto",
        gap: "16px",
      }}
    >
      {/* Header — spans full width */}
      <header className="col-span-2 flex items-center justify-between px-5 py-3 bg-white rounded-2xl border border-slate-200 shadow-sm">
        <h1 className="text-base font-bold text-slate-800">
          Canvas Video Player
        </h1>
        <div className="flex items-center gap-3">
          <span className="text-[10px] text-slate-300 hidden sm:inline">
            Space: play/pause · ←→: seek ±5s · Click word to jump
          </span>
          <button
            onClick={() => dispatch({ type: "RESET" })}
            className="text-xs text-slate-400 hover:text-red-500 transition-colors cursor-pointer"
          >
            ✕ Reset
          </button>
        </div>
      </header>

      {/* Sidebar — left column, spans canvas + controls rows */}
      <aside className="row-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm min-h-0 overflow-hidden">
        <TranscriptSidebar />
      </aside>

      {/* Canvas — right column, main row */}
      <div className="flex items-center justify-center min-h-0 overflow-hidden bg-white rounded-2xl border border-slate-200 shadow-sm p-6 relative">
        <div className="w-full h-full flex items-center justify-center">
          <CanvasCompositor />
        </div>
      </div>

      {/* Controls — right column, below canvas */}
      <div>
        <PlaybackControls />
      </div>
    </div>
  );
}
