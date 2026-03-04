import clsx from "clsx";
import { useCallback } from "react";
import { usePlayer } from "../hooks/usePlayer";
import { usePlayerActions } from "../hooks/usePlayerActions";
import { RangeInput } from "./RangeInput";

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
  const { togglePlay, seek, setSpeed, setVolume, exportVideo, cancelExport } = usePlayerActions();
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

  const generateIntervalTicks = () => {
    const ticks = [];
    if (!duration) return ticks;

    let intervalSeconds = 5;
    if (duration > 600) intervalSeconds = 60;
    else if (duration > 300) intervalSeconds = 30;
    else if (duration > 120) intervalSeconds = 15;
    else if (duration > 30) intervalSeconds = 10;

    for (let t = 0; t <= duration; t += intervalSeconds) {
      const pct = (t / duration) * 100;
      ticks.push({ time: t, percent: pct });
    }
    return ticks;
  };

  const intervalTicks = generateIntervalTicks();

  return (
    <div className="flex flex-col gap-3 px-5 py-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
      {/* Timeline Editor Area */}
      <div className="relative w-full flex flex-col gap-2 shrink-0">
        
        {/* Top Interval Fixed Timestamps Track */}
        <div className="relative w-full h-4 pointer-events-none mt-1">
          {intervalTicks.map((tick, i) => (
            <div
              key={`tick-${i}`}
              className="absolute top-0 text-[10px] leading-tight text-slate-400 font-medium font-mono transform -translate-x-1/2 flex flex-col items-center gap-0.5"
              style={{ left: `${tick.percent}%` }}
            >
              <span>{formatTime(tick.time)}</span>
              <div className="w-px h-1 bg-slate-300 rounded-full" />
            </div>
          ))}
        </div>

        {/* Current Progress Range Input Track */}
        <div className="relative w-full h-2 flex items-center rounded-full">
          <RangeInput
            variant="medium"
            min={0}
            max={duration || 1}
            step={0.01}
            value={currentTime}
            onChange={handleSeek}
            className="absolute z-10 w-full hover:!bg-transparent focus:outline-none"
          />
        </div>

        {/* Skipped Timeline Chips Track */}
        {state.skippedRegions.length > 0 && (
        <div className="relative w-full h-3 rounded-full pointer-events-none mb-1">
          {/* Background track indicator for skipped timeline context */}
          <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-1 bg-slate-100 rounded-full" />
          
          {state.skippedRegions.map((region, i) => {
            const startPercent = Math.max(0, Math.min(100, (region.start / (duration || 1)) * 100));
            const endPercent = Math.max(0, Math.min(100, (region.end / (duration || 1)) * 100));
            const widthPercent = endPercent - startPercent;

            return (
              <div
                key={`chip-${i}`}
                className="absolute top-1/2 -translate-y-1/2 h-2.5 bg-[#ff4d4f] border border-white rounded-full shadow-[0_1px_3px_rgba(255,77,79,0.3)] z-0 hover:h-3 transition-all"
                style={{ left: `${startPercent}%`, width: `${widthPercent}%` }}
                title="Skipped region"
              />
            );
          })}
        </div>
        )}
      </div>

      {/* Controls row */}
      <div className="flex items-center gap-4 text-sm text-slate-600">
        {/* Play / Pause */}
        <button
          onClick={togglePlay}
          className="flex items-center justify-center w-9 h-9 rounded-full bg-blue-50 hover:bg-blue-100 text-blue-600 transition-all shadow-sm cursor-pointer"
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
              className={clsx(
                "px-2 py-0.5 rounded-lg text-xs font-medium transition-colors cursor-pointer",
                speed === s
                  ? "bg-blue-100 text-blue-700"
                  : "text-slate-400 hover:text-slate-600",
              )}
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
          <RangeInput
            variant="small"
            min={0}
            max={1}
            step={0.01}
            value={volume}
            onChange={handleVolume}
            className="!w-20"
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
            className="ml-2 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors cursor-pointer"
          >
            Export
          </button>
        )}
      </div>
    </div>
  );
}
