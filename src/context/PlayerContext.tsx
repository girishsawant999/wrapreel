import {
  DEFAULT_VIDEO_PADDING,
  DEFAULT_VIDEO_ROUNDING,
  TIME_SYNC_INTERVAL_MS,
} from "@/constants";
import type { PlaybackTime, PlayerAction, PlayerConfig } from "@/types";
import { mergeRegions, subtractRegion } from "@/utils/regions";
import {
  useCallback,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from "react";
import { PlaybackTimeContext } from "./PlaybackTimeContext";
import { PlayerConfigContext } from "./PlayerConfigContext";
import { PlayerDispatchContext } from "./PlayerDispatchContext";

// ── Default state ───────────────────────────────────────────────────────────

const initialConfig: PlayerConfig = {
  isPlaying: false,
  speed: 1,
  volume: 1,
  transcript: null,
  videoPadding: DEFAULT_VIDEO_PADDING,
  videoRounding: DEFAULT_VIDEO_ROUNDING,
  videoFileName: null,
  backgroundFileName: null,
  videoUrl: null,
  backgroundUrl: null,
  exporting: false,
  exportProgress: 0,
  skippedRegions: [],
};

const initialTime: PlaybackTime = { currentTime: 0, duration: 0 };

// ── Config reducer (low-frequency) ──────────────────────────────────────────

function configReducer(
  state: PlayerConfig,
  action: PlayerAction,
): PlayerConfig {
  switch (action.type) {
    case "PLAY":
      return { ...state, isPlaying: true };
    case "PAUSE":
      return { ...state, isPlaying: false };
    case "TOGGLE_PLAY":
      return { ...state, isPlaying: !state.isPlaying };
    case "SET_SPEED":
      return { ...state, speed: action.speed };
    case "SET_VOLUME":
      return { ...state, volume: action.volume };
    case "LOAD_TRANSCRIPT":
      return { ...state, transcript: action.transcript };
    case "LOAD_VIDEO":
      return { ...state, videoFileName: action.fileName, videoUrl: action.url };
    case "LOAD_BACKGROUND":
      return {
        ...state,
        backgroundFileName: action.fileName,
        backgroundUrl: action.url,
      };
    case "LOAD_DEFAULTS":
      return {
        ...state,
        videoUrl: action.videoUrl,
        backgroundUrl: action.backgroundUrl,
        transcript: action.transcript,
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
      return initialConfig;
    // Time-only actions are handled in the time reducer
    default:
      return state;
  }
}

// ── Time reducer (high-frequency) ───────────────────────────────────────────

function timeReducer(state: PlaybackTime, action: PlayerAction): PlaybackTime {
  switch (action.type) {
    case "SEEK":
      return { ...state, currentTime: action.time };
    case "SET_TIME":
      return state.currentTime === action.time
        ? state
        : { ...state, currentTime: action.time };
    case "SET_DURATION":
      return { ...state, duration: action.duration };
    case "RESET":
      return initialTime;
    default:
      return state;
  }
}

// ── Provider ────────────────────────────────────────────────────────────────

export function PlayerProvider({
  children,
}: Readonly<{ children: ReactNode }>) {
  const [config, dispatchConfig] = useReducer(configReducer, initialConfig);
  const [time, dispatchTime] = useReducer(timeReducer, initialTime);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Throttle SET_TIME dispatches to avoid 60fps React state updates
  const lastTimeSyncRef = useRef(0);

  const dispatch = useCallback((action: PlayerAction) => {
    // Route to both reducers but throttle time updates
    if (action.type === "SET_TIME") {
      const now = performance.now();
      if (now - lastTimeSyncRef.current < TIME_SYNC_INTERVAL_MS) return;
      lastTimeSyncRef.current = now;
      dispatchTime(action);
      return;
    }

    // SEEK, SET_DURATION, and RESET affect time immediately (user-initiated)
    if (
      action.type === "SEEK" ||
      action.type === "SET_DURATION" ||
      action.type === "RESET"
    ) {
      dispatchTime(action);
    }

    // Config reducer handles everything except SET_TIME
    dispatchConfig(action);
  }, []);

  const dispatchValue = useMemo(() => ({ dispatch, videoRef }), [dispatch]);

  return (
    <PlayerDispatchContext.Provider value={dispatchValue}>
      <PlayerConfigContext.Provider value={config}>
        <PlaybackTimeContext.Provider value={time}>
          {children}
        </PlaybackTimeContext.Provider>
      </PlayerConfigContext.Provider>
    </PlayerDispatchContext.Provider>
  );
}
