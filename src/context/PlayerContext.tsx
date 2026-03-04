import {
  createContext,
  useMemo,
  useReducer,
  useRef,
  type Dispatch,
  type ReactNode,
  type RefObject,
} from "react";
import type { PlayerAction, PlayerState, VideoPosition } from "../types";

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
