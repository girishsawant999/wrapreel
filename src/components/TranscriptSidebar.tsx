import { useCallback, useEffect, useMemo, useRef } from "react";
import { usePlayer } from "../hooks/usePlayer";
import { usePlayerActions } from "../hooks/usePlayerActions";

export default function TranscriptSidebar() {
  const { state, dispatch } = usePlayer();
  const { seek } = usePlayerActions();
  const { transcript, playback } = state;
  const { currentTime } = playback;

  const containerRef = useRef<HTMLDivElement>(null);
  const activeWordRef = useRef<HTMLButtonElement | null>(null);
  const lastActiveIndex = useRef<number>(-1);

  // ── Find the active word index ────────────────────────────────────────────

  const activeIndex = useMemo(() => {
    if (!transcript) return -1;
    return transcript.words.findIndex(
      (w) => currentTime >= w.start && currentTime < w.end,
    );
  }, [transcript, currentTime]);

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
      // Fallback: chunk every ~10s if sentences are too long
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
    return result;
  }, [transcript]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  // ── Auto-scroll when active word changes ──────────────────────────────────

  useEffect(() => {
    if (activeIndex === lastActiveIndex.current) return;
    lastActiveIndex.current = activeIndex;

    if (activeWordRef.current) {
      activeWordRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [activeIndex]);

  // ── Click handler ─────────────────────────────────────────────────────────

  const handleWordClick = useCallback(
    (start: number) => {
      seek(start);
    },
    [seek],
  );

  // ── Empty state ───────────────────────────────────────────────────────────

  const getWordClasses = useCallback((isActive: boolean, isPast: boolean) => {
    if (isActive)
      return "bg-primary-100 text-primary-700 font-semibold scale-105";
    if (isPast) return "text-slate-400";
    return "text-slate-700 hover:text-primary-500";
  }, []);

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
      <div className="px-5 py-4 border-b border-slate-200 shrink-0">
        <h2 className="text-sm font-semibold text-slate-700">Transcript</h2>
        <p className="text-xs text-slate-400 mt-0.5">Click any word to seek</p>
      </div>

      {/* Words */}
      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto px-5 py-4 transcript-scroll space-y-4"
      >
        {groups.map((group, groupIndex) => (
          <div
            key={`group-${group.start}-${groupIndex}`}
            className="flex gap-4 group"
          >
            <button
              onClick={() => seek(group.start)}
              className="text-primary-600/70 hover:text-primary-600 font-mono text-xs pt-1.5 shrink-0 w-10 text-left transition-colors"
            >
              {formatTime(group.start)}
            </button>
            <p className="leading-7 text-sm flex-1">
              {group.words.map((word, wIdx) => {
                const i = group.originalIndices[wIdx];
                const isActive = i === activeIndex;
                const isPast = word.end <= currentTime;

                return (
                  <button
                    key={`${i}-${word.start}`}
                    type="button"
                    ref={isActive ? activeWordRef : undefined}
                    onClick={() => handleWordClick(word.start)}
                    className={`
                      cursor-pointer rounded px-0.5 py-0.5 transition-all duration-150 inline-block
                      bg-transparent border-none font-inherit text-sm
                      ${getWordClasses(isActive, isPast)}
                    `}
                  >
                    {word.text}{" "}
                  </button>
                );
              })}
            </p>
          </div>
        ))}
      </div>

      {/* Video Settings */}
      <div className="px-5 py-4 border-b border-slate-200 shrink-0">
        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">
          Video Settings
        </h3>
        <div className="space-y-3">
          {/* Padding slider */}
          <div>
            <div className="flex justify-between text-xs text-slate-500 mb-1.5">
              <span>Padding</span>
              <span className="font-mono text-slate-400">
                {state.videoPadding}px
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={140}
              step={1}
              value={state.videoPadding}
              onChange={(e) =>
                dispatch({
                  type: "SET_VIDEO_PADDING",
                  padding: Number(e.target.value),
                })
              }
              className="progress-pill"
            />
          </div>

          {/* Rounding slider */}
          <div>
            <div className="flex justify-between text-xs text-slate-500 mb-1.5">
              <span>Corner Radius</span>
              <span className="font-mono text-slate-400">
                {state.videoRounding}px
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={64}
              step={1}
              value={state.videoRounding}
              onChange={(e) =>
                dispatch({
                  type: "SET_VIDEO_ROUNDING",
                  rounding: Number(e.target.value),
                })
              }
              className="progress-pill"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
