import { useCallback } from "react";
import { usePlayer } from "../hooks/usePlayer";
import { usePlayerActions } from "../hooks/usePlayerActions";

// ── Helpers ─────────────────────────────────────────────────────────────────

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

const SPEEDS = [0.5, 1, 1.5, 2];

function getVolumeIcon(volume: number): string {
  if (volume === 0) return "\uD83D\uDD07";
  if (volume < 0.5) return "\uD83D\uDD09";
  return "\uD83D\uDD0A";
}

// ── Component ───────────────────────────────────────────────────────────────

export default function PlaybackControls() {
  const { state } = usePlayer();
  const { togglePlay, seek, setSpeed, setVolume, exportVideo, cancelExport } =
    usePlayerActions();
  const { isPlaying, currentTime, duration, speed, volume } = state.playback;
  const { exporting, exportProgress } = state;

  const handleSeek = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      seek(Number.parseFloat(e.target.value));
    },
    [seek],
  );

  const handleVolume = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setVolume(Number.parseFloat(e.target.value));
    },
    [setVolume],
  );

  return (
    <div className="flex flex-col gap-2 px-4 py-3 bg-white rounded-2xl border border-slate-200 shadow-sm">
      {/* Seek bar */}
      <input
        type="range"
        min={0}
        max={duration || 1}
        step={0.01}
        value={currentTime}
        onChange={handleSeek}
        className="progress-pill shadow-sm"
      />

      {/* Controls row */}
      <div className="flex items-center gap-4 text-sm text-slate-600">
        {/* Play / Pause */}
        <button
          onClick={togglePlay}
          className="flex items-center justify-center w-9 h-9 rounded-full text-white
            bg-linear-to-b from-primary-650 to-primary-750 hover:from-primary-800 hover:to-primary-800
            transition-all shadow-sm cursor-pointer"
          title={isPlaying ? "Pause" : "Play"}
        >
          {isPlaying ? (
            <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
              <rect x="2" y="1" width="3.5" height="12" rx="1" />
              <rect x="8.5" y="1" width="3.5" height="12" rx="1" />
            </svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
              <path d="M3 1.5v11l9-5.5z" />
            </svg>
          )}
        </button>

        {/* Time display */}
        <span className="font-mono text-xs text-slate-500 min-w-22.5">
          {formatTime(currentTime)} / {formatTime(duration)}
        </span>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Speed selector */}
        <div className="flex items-center gap-1">
          {SPEEDS.map((s) => (
            <button
              key={s}
              onClick={() => setSpeed(s)}
              className={`px-2 py-0.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                speed === s
                  ? "bg-primary-100 text-primary-700"
                  : "text-slate-400 hover:text-slate-600"
              }`}
            >
              {s}x
            </button>
          ))}
        </div>

        {/* Volume */}
        <div className="flex items-center gap-2">
          <span className="text-slate-400" title="Volume">
            {getVolumeIcon(volume)}
          </span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={volume}
            onChange={handleVolume}
            className="w-20 h-1 rounded-full accent-primary-500 cursor-pointer appearance-none bg-slate-200
              [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3
              [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full
              [&::-webkit-slider-thumb]:bg-primary-500 [&::-webkit-slider-thumb]:cursor-pointer"
          />
        </div>
        {/* Export Video */}
        {exporting ? (
          <div className="flex items-center gap-2 ml-2 bg-slate-100 px-2 py-1 rounded-lg">
            <div className="w-16 h-1.5 bg-slate-300 rounded-full overflow-hidden">
              <div 
                className="h-full bg-green-500 transition-all duration-300"
                style={{ width: `${Math.round(exportProgress)}%` }} 
              />
            </div>
            <span className="text-xs font-semibold text-green-700 w-9 text-right inline-block">
              {Math.round(exportProgress)}%
            </span>
            <button
              onClick={() => cancelExport()}
              className="ml-1 flex items-center justify-center w-5 h-5 bg-slate-200 hover:bg-red-100 hover:text-red-600 text-slate-500 rounded-full transition-colors cursor-pointer"
            >
              <svg width="10" height="10" viewBox="0 0 14 14" fill="currentColor">
                <path d="M14 1.41L12.59 0 7 5.59 1.41 0 0 1.41 5.59 7 0 12.59 1.41 14 7 8.41 12.59 14 14 12.59 8.41 7 14 1.41z"/>
              </svg>
            </button>
          </div>
        ) : (
          <button
            onClick={() => exportVideo()}
            className="ml-2 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors cursor-pointer"
          >
            Export
          </button>
        )}
      </div>
    </div>
  );
}
