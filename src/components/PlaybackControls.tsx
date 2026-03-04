import { PLAYBACK_SPEEDS } from "@/constants";
import { usePlaybackTime, usePlayerConfig } from "@/hooks/usePlayer";
import { usePlayerActions } from "@/hooks/usePlayerActions";
import { formatTime } from "@/utils/formatTime";
import { toAdjustedTime, totalSkippedDuration } from "@/utils/regions";
import {
  CornersInIcon,
  CornersOutIcon,
  DownloadSimpleIcon,
  PauseIcon,
  PlayIcon,
  SpeakerHighIcon,
  SpeakerLowIcon,
  SpeakerNoneIcon,
  XIcon,
} from "@phosphor-icons/react";
import clsx from "clsx";
import { memo, useCallback, useMemo } from "react";
import { RangeInput } from "./RangeInput";

// ── Helpers ─────────────────────────────────────────────────────────────────

function getVolumeIcon(volume: number) {
  if (volume === 0) return <SpeakerNoneIcon size={16} />;
  if (volume < 0.5) return <SpeakerLowIcon size={16} />;
  return <SpeakerHighIcon size={16} />;
}

// ── Component ───────────────────────────────────────────────────────────────

interface PlaybackControlsProps {
  canvasContainerRef: React.RefObject<HTMLDivElement | null>;
  isFullscreen: boolean;
}

function PlaybackControls({
  canvasContainerRef,
  isFullscreen,
}: Readonly<PlaybackControlsProps>) {
  const config = usePlayerConfig();
  const { currentTime, duration } = usePlaybackTime();
  const { togglePlay, seek, setSpeed, setVolume, exportVideo, cancelExport } =
    usePlayerActions();
  const {
    isPlaying,
    speed,
    volume,
    exporting,
    exportProgress,
    skippedRegions,
  } = config;

  const toggleFullscreen = useCallback(() => {
    if (!canvasContainerRef.current) return;
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      canvasContainerRef.current.requestFullscreen();
    }
  }, [canvasContainerRef]);

  const sortedSkipped = useMemo(
    () => [...skippedRegions].sort((a, b) => a.start - b.start),
    [skippedRegions],
  );
  const adjustedDuration = duration - totalSkippedDuration(sortedSkipped);
  const adjustedCurrentTime = toAdjustedTime(currentTime, sortedSkipped);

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

  const handleSpeedChange = useCallback(
    (s: number) => {
      setSpeed(s);
    },
    [setSpeed],
  );

  const handleSkipRegionClick = useCallback(
    (start: number) => {
      seek(start);
    },
    [seek],
  );

  const intervalTicks = useMemo(() => {
    const ticks: { time: number; percent: number }[] = [];
    if (!duration) return ticks;

    const effectiveDuration =
      adjustedDuration > 0 ? adjustedDuration : duration;

    let intervalSeconds = 5;
    if (effectiveDuration > 600) intervalSeconds = 60;
    else if (effectiveDuration > 300) intervalSeconds = 30;
    else if (effectiveDuration > 120) intervalSeconds = 15;
    else if (effectiveDuration > 30) intervalSeconds = 10;

    for (let t = 0; t <= duration; t += intervalSeconds) {
      ticks.push({ time: t, percent: (t / duration) * 100 });
    }
    return ticks;
  }, [duration, adjustedDuration]);

  return (
    <div className="flex flex-col gap-5 px-5 py-5 bg-white rounded-2xl border border-slate-200 shadow-sm">
      {/* Timeline Editor Area */}
      <div className="relative w-full flex flex-col gap-3 shrink-0">
        {/* Interval timestamps */}
        <div className="relative w-full h-4 pointer-events-none mt-1">
          {intervalTicks.map((tick) => (
            <div
              key={`tick-${tick.time}`}
              className="absolute top-0 text-[10px] leading-tight text-slate-400 font-medium font-mono transform -translate-x-1/2 flex flex-col items-center gap-0.5"
              style={{ left: `${tick.percent}%` }}
            >
              <span>{formatTime(tick.time)}</span>
              <div className="w-px h-1 bg-slate-300 rounded-full" />
            </div>
          ))}
          {/* Total Duration Tick */}
          {duration > 0 && (
            <div
              className="absolute top-0 text-[10px] leading-tight text-slate-500 font-medium font-mono transform -translate-x-1/2 flex flex-col items-center gap-0.5"
              style={{ left: `100%` }}
            >
              <span>{formatTime(duration)}</span>
              <div className="w-px h-1 bg-slate-400 rounded-full" />
            </div>
          )}
        </div>

        {/* Progress slider */}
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

        {/* Skip region chips */}
        {skippedRegions.length > 0 && (
          <div className="relative w-full h-3 rounded-full pointer-events-none mb-1">
            <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-1 bg-slate-100 rounded-full" />

            {skippedRegions.map((region) => {
              const startPct = Math.max(
                0,
                Math.min(100, (region.start / (duration || 1)) * 100),
              );
              const endPct = Math.max(
                0,
                Math.min(100, (region.end / (duration || 1)) * 100),
              );
              return (
                <button
                  key={`${region.start}-${region.end}`}
                  className="absolute top-1/2 -translate-y-1/2 h-2.5 bg-[#ff4d4f] border border-white rounded-full shadow-[0_1px_3px_rgba(255,77,79,0.3)] z-10 hover:h-3 transition-all group pointer-events-auto cursor-pointer"
                  style={{
                    left: `${startPct}%`,
                    width: `${endPct - startPct}%`,
                  }}
                  onClick={() => handleSkipRegionClick(region.start)}
                  title={`Skip region: ${formatTime(region.start)} - ${formatTime(region.end)}`}
                >
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 px-1.5 py-0.5 bg-red-600 text-white text-[10px] font-mono font-medium rounded shadow-md opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-30">
                    {formatTime(region.start)} - {formatTime(region.end)}
                  </div>
                </button>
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
            <PauseIcon size={14} weight="fill" />
          ) : (
            <PlayIcon size={14} weight="fill" />
          )}
        </button>

        {/* Time display */}
        <span className="font-mono text-xs text-slate-500 min-w-22.5">
          {formatTime(adjustedCurrentTime)} / {formatTime(adjustedDuration)}
        </span>

        <div className="flex-1" />

        <div className="w-px h-5 bg-slate-200 hidden sm:block" />

        {/* Speed selector */}
        <div className="flex items-center gap-1">
          {PLAYBACK_SPEEDS.map((s) => (
            <button
              key={s}
              onClick={() => handleSpeedChange(s)}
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

        <div className="w-px h-5 bg-slate-200 hidden sm:block" />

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
          <div className="w-px h-5 bg-slate-200 hidden sm:block" />
        </div>

        {/* Fullscreen */}
        <button
          onClick={toggleFullscreen}
          className="flex items-center justify-center w-9 h-9 rounded-full bg-blue-50 hover:bg-blue-100 text-blue-600 transition-all shadow-sm cursor-pointer"
          title={isFullscreen ? "Exit fullscreen (F)" : "Fullscreen (F)"}
        >
          {isFullscreen ? (
            <CornersInIcon size={16} weight="bold" />
          ) : (
            <CornersOutIcon size={16} weight="bold" />
          )}
        </button>

        {/* Export */}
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
              onClick={cancelExport}
              className="ml-1 flex items-center justify-center w-5 h-5 bg-slate-200 hover:bg-red-100 hover:text-red-600 text-slate-500 rounded-full transition-colors cursor-pointer"
            >
              <XIcon size={10} />
            </button>
          </div>
        ) : (
          <button
            onClick={exportVideo}
            className="ml-2 flex items-center gap-2 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors cursor-pointer"
          >
            Export
            <DownloadSimpleIcon weight="bold" size={14} />
          </button>
        )}
      </div>
    </div>
  );
}

export default memo(PlaybackControls);
