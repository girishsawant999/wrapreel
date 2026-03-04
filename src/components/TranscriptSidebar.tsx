import {
  usePlaybackTime,
  usePlayerConfig,
  usePlayerDispatch,
} from "@/hooks/usePlayer";
import { usePlayerActions } from "@/hooks/usePlayerActions";
import { formatTime } from "@/utils/formatTime";
import { Info } from "@phosphor-icons/react";
import clsx from "clsx";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RangeInput } from "./RangeInput";

// ── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Binary search for the active word index at a given time.
 * Words must be sorted by `start`. Falls back to -1 if none match.
 */
function findActiveWordIndex(
  words: { start: number; end: number }[],
  time: number,
): number {
  let lo = 0;
  let hi = words.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >>> 1;
    if (time < words[mid].start) {
      hi = mid - 1;
    } else if (time >= words[mid].end) {
      lo = mid + 1;
    } else {
      return mid;
    }
  }
  return -1;
}

// ── Component ───────────────────────────────────────────────────────────────

function TranscriptSidebar() {
  const config = usePlayerConfig();
  const { dispatch } = usePlayerDispatch();
  const { currentTime } = usePlaybackTime();
  const { seek, skipRegion, unskipRegion } = usePlayerActions();
  const { transcript, skippedRegions } = config;

  const [isEditMode, setIsEditMode] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const activeWordRef = useRef<HTMLButtonElement | null>(null);
  const lastActiveIndex = useRef(-1);

  // ── Find the active word index (binary search) ────────────────────────────

  const activeIndex = useMemo(() => {
    if (!transcript) return -1;
    return findActiveWordIndex(transcript.words, currentTime);
  }, [transcript, currentTime]);

  // ── Group words into paragraphs ───────────────────────────────────────────

  const groups = useMemo(() => {
    if (!transcript) return [];

    type Group = {
      start: number;
      words: typeof transcript.words;
      originalIndices: number[];
    };
    const result: Group[] = [];
    let currentGroup: Group | null = null;

    transcript.words.forEach((word, index) => {
      const prevWord = index > 0 ? transcript.words[index - 1] : null;
      const isNewSentence = prevWord && /[.!?]$/.test(prevWord.text);
      const isTooLong = currentGroup && word.start - currentGroup.start > 15;

      if (!currentGroup || isNewSentence || isTooLong) {
        currentGroup = {
          start: word.start,
          words: [word],
          originalIndices: [index],
        };
        result.push(currentGroup);
      } else {
        currentGroup.words.push(word);
        currentGroup.originalIndices.push(index);
      }
    });

    return result.map((group) => ({
      ...group,
      end: group.words[group.words.length - 1].end,
    }));
  }, [transcript]);

  // ── Auto-scroll on active word change ─────────────────────────────────────

  useEffect(() => {
    if (activeIndex === lastActiveIndex.current) return;
    lastActiveIndex.current = activeIndex;

    activeWordRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }, [activeIndex]);

  // ── Click handler ─────────────────────────────────────────────────────────

  const handleWordClick = useCallback((start: number) => seek(start), [seek]);

  const getWordClasses = useCallback((isActive: boolean, isPast: boolean) => {
    return clsx(
      "transition-all duration-150 rounded-sm",
      isActive &&
        "bg-blue-200/60 text-blue-900 shadow-[0_0_0_2px] shadow-blue-200/60 ring-1 ring-blue-300",
      !isActive && isPast && "text-slate-400",
      !isActive &&
        !isPast &&
        "text-slate-600 hover:text-blue-600 hover:bg-blue-50/80",
    );
  }, []);

  const toggleEditMode = useCallback(() => {
    setIsEditMode((prev) => !prev);
  }, []);

  const handleTimestampClick = useCallback(
    (e: React.MouseEvent, groupStart: number) => {
      e.stopPropagation();
      if (!isEditMode) seek(groupStart);
    },
    [isEditMode, seek],
  );

  const handleGroupSkipToggle = useCallback(
    (e: React.MouseEvent, groupStart: number, groupEnd: number, isSkipped: boolean) => {
      e.stopPropagation();
      if (isSkipped) {
        unskipRegion(groupStart, groupEnd);
      } else {
        skipRegion(groupStart, groupEnd, false);
      }
    },
    [unskipRegion, skipRegion],
  );

  const handleWordClickInContext = useCallback(
    (
      e: React.MouseEvent,
      wordStart: number,
      wordEnd: number,
      isWordSkipped: boolean,
    ) => {
      e.stopPropagation();
      if (isEditMode) {
        if (isWordSkipped) {
          unskipRegion(wordStart, wordEnd);
        } else {
          skipRegion(wordStart, wordEnd, false);
        }
      } else {
        handleWordClick(wordStart);
      }
    },
    [isEditMode, unskipRegion, skipRegion, handleWordClick],
  );

  const handlePaddingChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      dispatch({ type: "SET_VIDEO_PADDING", padding: Number(e.target.value) });
    },
    [dispatch],
  );

  const handleRoundingChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      dispatch({ type: "SET_VIDEO_ROUNDING", rounding: Number(e.target.value) });
    },
    [dispatch],
  );

  // ── Empty state ───────────────────────────────────────────────────────────

  if (!transcript) {
    return (
      <div className="flex items-center justify-center h-full text-slate-400 text-sm">
        No transcript loaded
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-200 shrink-0 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-700">Transcript</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {isEditMode ? "Edit skip boundaries" : "Click any word to seek"}
          </p>
        </div>
        <button
          onClick={toggleEditMode}
          className={clsx(
            "px-3 py-1.5 rounded-full text-xs font-medium transition-colors border shadow-sm",
            isEditMode
              ? "bg-red-100 text-red-700 hover:bg-red-200 border-red-200"
              : "bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-800 border-slate-200",
          )}
        >
          {isEditMode ? "Done Editing" : "Edit Skips"}
        </button>
      </div>

      {isEditMode && (
        <div className="px-4 py-3 bg-gray-50 border-b border-gray-100 flex items-start gap-2.5 shrink-0">
          <Info size={16} className="text-gray-500 mt-0.5 shrink-0" />
          <p className="text-[11px] text-gray-400 leading-relaxed">
            Click on individual words to toggle skipping them, or use the{" "}
            <strong>Skip all</strong> button next to a timestamp to skip an
            entire paragraph at once.
          </p>
        </div>
      )}

      {/* Words */}
      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto px-5 py-4 transcript-scroll space-y-4"
      >
        {groups.map((group, groupIndex) => {
          const isSkipped = skippedRegions.some(
            (region) => group.start >= region.start && group.end <= region.end,
          );

          return (
            <div
              key={`group-${group.start}-${groupIndex}`}
              className={clsx(
                "flex gap-4 group p-2 rounded-lg transition-all hover:bg-slate-50",
                isSkipped && "bg-slate-100 opacity-60 grayscale-[50%]",
              )}
            >
              <div className="flex flex-col gap-1 w-16 shrink-0 pt-1.5">
                <button
                  onClick={(e) => handleTimestampClick(e, group.start)}
                  className={clsx(
                    "text-blue-600/70 hover:text-blue-600 font-mono text-xs text-left transition-colors",
                    isEditMode && "cursor-default hover:text-blue-600/70",
                  )}
                >
                  {formatTime(group.start)}
                  <br />
                  <span className="text-[10px] text-slate-400">
                    {formatTime(group.end)}
                  </span>
                </button>
                {isEditMode && (
                  <button
                    onClick={(e) => handleGroupSkipToggle(e, group.start, group.end, isSkipped)}
                    className={clsx(
                      "mt-1 px-1.5 py-1 text-[10px] font-medium rounded-md shadow-sm transition-colors w-full focus:outline-none",
                      isSkipped
                        ? "text-green-700 bg-green-100 hover:bg-green-200 border border-green-300"
                        : "text-white bg-red-500 hover:bg-red-600",
                    )}
                  >
                    {isSkipped ? "Unskip" : "Skip all"}
                  </button>
                )}
              </div>
              <p className="leading-7 text-sm flex-1 pt-1.5">
                {group.words.map((word, wIdx) => {
                  const i = group.originalIndices[wIdx];
                  const isActive = i === activeIndex;
                  const isPast = word.end <= currentTime;
                  const isWordSkipped = skippedRegions.some(
                    (region) =>
                      word.start >= region.start && word.end <= region.end,
                  );

                  return (
                    <button
                      key={`${i}-${word.start}`}
                      type="button"
                      ref={isActive ? activeWordRef : undefined}
                      onClick={(e) =>
                        handleWordClickInContext(
                          e,
                          word.start,
                          word.end,
                          isWordSkipped,
                        )
                      }
                      className={clsx(
                        "cursor-pointer rounded px-0.5 py-0.5 transition-all duration-150 inline-block",
                        "bg-transparent border-none font-inherit text-sm",
                        isWordSkipped
                          ? "text-slate-400 line-through decoration-slate-400 decoration-1 bg-slate-100/50"
                          : getWordClasses(isActive, isPast),
                        isEditMode &&
                          !isWordSkipped &&
                          "hover:bg-red-100 hover:text-red-700",
                        !isEditMode &&
                          isWordSkipped &&
                          "hover:bg-green-100 hover:text-green-700 hover:no-underline",
                      )}
                      title={
                        isEditMode
                          ? isWordSkipped
                            ? "Click to unskip"
                            : "Click to skip"
                          : undefined
                      }
                    >
                      {word.text}{" "}
                    </button>
                  );
                })}
              </p>
            </div>
          );
        })}
      </div>

      {/* Video Settings */}
      <div className="m-4 px-5 py-4 border border-slate-200 bg-white rounded-xl shadow-sm shrink-0">
        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">
          Video Settings
        </h3>
        <div className="space-y-3">
          {/* Padding slider */}
          <div>
            <div className="flex justify-between text-xs text-slate-500 mb-1.5">
              <span>Padding</span>
              <span className="font-mono text-slate-400">
                {config.videoPadding}px
              </span>
            </div>
            <RangeInput
              variant="medium"
              min={0}
              max={220}
              step={1}
              value={config.videoPadding}
              onChange={handlePaddingChange}
            />
          </div>

          {/* Rounding slider */}
          <div>
            <div className="flex justify-between text-xs text-slate-500 mb-1.5">
              <span>Corner Radius</span>
              <span className="font-mono text-slate-400">
                {config.videoRounding}px
              </span>
            </div>
            <RangeInput
              variant="medium"
              min={0}
              max={64}
              step={1}
              value={config.videoRounding}
              onChange={handleRoundingChange}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default memo(TranscriptSidebar);
