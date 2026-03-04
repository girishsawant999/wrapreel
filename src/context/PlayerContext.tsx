import {
  createContext,
  useMemo,
  useReducer,
  useRef,
  type Dispatch,
  type ReactNode,
  type RefObject,
} from "react";
import type {
  PlayerAction,
  PlayerState,
  SkipRegion,
  VideoPosition,
} from "../types";

function mergeRegions(regions: SkipRegion[]): SkipRegion[] {
  if (regions.length === 0) return [];
  const sorted = [...regions].sort((a, b) => a.start - b.start);
  const merged = [sorted[0]];
  for (let i = 1; i < sorted.length; i++) {
    const last = merged[merged.length - 1];
    const current = sorted[i];
    if (current.start <= last.end) {
      last.end = Math.max(last.end, current.end);
    } else {
      merged.push({ ...current });
    }
  }
  return merged;
}

function subtractRegion(
  regions: SkipRegion[],
  regionToRemove: SkipRegion,
): SkipRegion[] {
  const result: SkipRegion[] = [];
  for (const r of regions) {
    // We add a tiny epsilon (0.01) to prevent floating point issues when checking overlap
    if (
      r.end <= regionToRemove.start + 0.001 ||
      r.start >= regionToRemove.end - 0.001
    ) {
      result.push(r);
    } else {
      if (r.start < regionToRemove.start) {
        result.push({ start: r.start, end: regionToRemove.start });
      }
      if (r.end > regionToRemove.end) {
        result.push({ start: regionToRemove.end, end: r.end });
      }
    }
  }
  return result;
}

// ── Default state ───────────────────────────────────────────────────────────

const DEFAULT_VIDEO_POSITION: VideoPosition = {
  x: 0.15,
  y: 0.15,
  width: 0.7,
  height: 0.7,
};

const initialState: PlayerState = {
  playback: {
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    speed: 1,
    volume: 1,
  },
  transcript: null,
  videoPosition: DEFAULT_VIDEO_POSITION,
  videoPadding: 80,
  videoRounding: 24,
  videoFile: null,
  backgroundFile: null,
  videoUrl: null,
  backgroundUrl: null,
  exporting: false,
  exportProgress: 0,
  skippedRegions: [],
};

// ── Reducer ─────────────────────────────────────────────────────────────────

function playerReducer(state: PlayerState, action: PlayerAction): PlayerState {
  switch (action.type) {
    case "PLAY":
      return { ...state, playback: { ...state.playback, isPlaying: true } };

    case "PAUSE":
      return { ...state, playback: { ...state.playback, isPlaying: false } };

    case "TOGGLE_PLAY":
      return {
        ...state,
        playback: { ...state.playback, isPlaying: !state.playback.isPlaying },
      };

    case "SEEK":
      return {
        ...state,
        playback: { ...state.playback, currentTime: action.time },
      };

    case "SET_TIME": {
      if (state.playback.currentTime === action.time) return state;
      return {
        ...state,
        playback: { ...state.playback, currentTime: action.time },
      };
    }

    case "SET_DURATION":
      return {
        ...state,
        playback: { ...state.playback, duration: action.duration },
      };

    case "SET_SPEED":
      return {
        ...state,
        playback: { ...state.playback, speed: action.speed },
      };

    case "SET_VOLUME":
      return {
        ...state,
        playback: { ...state.playback, volume: action.volume },
      };

    case "LOAD_TRANSCRIPT":
      return { ...state, transcript: action.transcript };

    case "LOAD_VIDEO":
      return { ...state, videoFile: action.file, videoUrl: action.url };

    case "LOAD_BACKGROUND":
      return {
        ...state,
        backgroundFile: action.file,
        backgroundUrl: action.url,
      };

    case "LOAD_DEFAULTS":
      return {
        ...state,
        videoUrl: action.videoUrl,
        backgroundUrl: action.backgroundUrl,
        transcript: action.transcript,
      };

    case "SET_VIDEO_POSITION":
      return {
        ...state,
        videoPosition: { ...state.videoPosition, ...action.position },
      };

    case "SET_VIDEO_PADDING":
      return { ...state, videoPadding: action.padding };

    case "SET_VIDEO_ROUNDING":
      return { ...state, videoRounding: action.rounding };

    case "SET_EXPORTING":
      return { ...state, exporting: action.exporting };

    case "SET_EXPORT_PROGRESS":
      return { ...state, exportProgress: action.progress };

    case "SKIP_REGION":
      return {
        ...state,
        skippedRegions: mergeRegions([...state.skippedRegions, action.region]),
      };

    case "UNSKIP_REGION":
      return {
        ...state,
        skippedRegions: subtractRegion(state.skippedRegions, action.region),
      };

    case "RESET":
      return initialState;

    default:
      return state;
  }
}

// ── Context ─────────────────────────────────────────────────────────────────

interface PlayerContextValue {
  state: PlayerState;
  dispatch: Dispatch<PlayerAction>;
  videoRef: RefObject<HTMLVideoElement | null>;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);

export { PlayerContext };

// ── Provider ────────────────────────────────────────────────────────────────

export function PlayerProvider({
  children,
}: Readonly<{ children: ReactNode }>) {
  const [state, dispatch] = useReducer(playerReducer, initialState);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const value = useMemo(() => ({ state, dispatch, videoRef }), [state]);

  return (
    <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>
  );
}
