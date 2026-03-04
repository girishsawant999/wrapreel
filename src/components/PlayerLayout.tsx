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
      className="h-screen bg-[#fafafb] grid p-4 sm:p-6 lg:p-8 text-zinc-800"
      style={{
        gridTemplateColumns: "minmax(280px, 1fr) 3fr",
        gridTemplateRows: "auto 1fr auto",
        gap: "24px",
      }}
    >
      {/* Header — spans full width */}
      <header className="col-span-2 flex items-center justify-between px-6 py-4 bg-white/60 backdrop-blur-md rounded-2xl border border-black/[0.04] shadow-[0_2px_12px_rgba(0,0,0,0.01)]">
        <h1 className="text-[15px] font-semibold tracking-tight text-zinc-900">
          Canvas Video Player
        </h1>
        <div className="flex items-center gap-4">
          <span className="text-[11px] font-medium tracking-wide text-zinc-400 uppercase hidden sm:inline">
            Space to play/pause · ←→ to seek · Click word to jump
          </span>
          <button
            onClick={() => dispatch({ type: "RESET" })}
            className="text-xs font-medium text-zinc-400 hover:text-red-500 transition-colors cursor-pointer flex items-center gap-1.5 bg-zinc-100 hover:bg-red-50 px-2.5 py-1.5 rounded-md"
          >
            ✕ Reset
          </button>
        </div>
      </header>

      {/* Sidebar — left column, spans canvas + controls rows */}
      <aside className="row-span-2 bg-white rounded-2xl border border-black/[0.04] shadow-[0_4px_24px_rgba(0,0,0,0.02)] min-h-0 overflow-hidden flex flex-col">
        <TranscriptSidebar />
      </aside>

      {/* Canvas — right column, main row */}
      <div className="flex items-center justify-center min-h-0 overflow-hidden bg-zinc-100/50 rounded-2xl border border-black/[0.03] p-6 relative group">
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
