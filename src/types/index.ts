// ── Word-level transcript types ─────────────────────────────────────────────

export interface Word {
  text: string;
  start: number;
  end: number;
  type: string;
}

export interface Transcript {
  text: string;
  words: Word[];
}

// ── Video position on canvas (normalized 0–1 values) ────────────────────────

export interface VideoPosition {
  /** Horizontal offset from left (0 = left edge, 1 = right edge) */
  x: number;
  /** Vertical offset from top (0 = top edge, 1 = bottom edge) */
  y: number;
  /** Width as fraction of canvas width */
  width: number;
  /** Height as fraction of canvas height */
  height: number;
}

// ── Playback state ──────────────────────────────────────────────────────────

export interface PlaybackState {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  speed: number;
  volume: number;
}

// ── Composite of all player state ───────────────────────────────────────────

export interface SkipRegion {
  start: number;
  end: number;
}

export interface PlayerState {
  playback: PlaybackState;
  transcript: Transcript | null;
  videoPosition: VideoPosition;
  videoPadding: number;
  videoRounding: number;
  videoFile: File | null;
  backgroundFile: File | null;
  videoUrl: string | null;
  backgroundUrl: string | null;
  exporting: boolean;
  exportProgress: number;
  skippedRegions: SkipRegion[];
}

// ── Actions ─────────────────────────────────────────────────────────────────

export type PlayerAction =
  | { type: "PLAY" }
  | { type: "PAUSE" }
  | { type: "TOGGLE_PLAY" }
  | { type: "SEEK"; time: number }
  | { type: "SET_TIME"; time: number }
  | { type: "SET_DURATION"; duration: number }
  | { type: "SET_SPEED"; speed: number }
  | { type: "SET_VOLUME"; volume: number }
  | { type: "LOAD_TRANSCRIPT"; transcript: Transcript }
  | { type: "LOAD_VIDEO"; file: File; url: string }
  | { type: "LOAD_BACKGROUND"; file: File; url: string }
  | {
      type: "LOAD_DEFAULTS";
      videoUrl: string;
      backgroundUrl: string;
      transcript: Transcript;
    }
  | { type: "SET_VIDEO_POSITION"; position: Partial<VideoPosition> }
  | { type: "SET_VIDEO_PADDING"; padding: number }
  | { type: "SET_VIDEO_ROUNDING"; rounding: number }
  | { type: "SET_EXPORTING"; exporting: boolean }
  | { type: "SET_EXPORT_PROGRESS"; progress: number }
  | { type: "SKIP_REGION"; region: SkipRegion }
  | { type: "UNSKIP_REGION"; region: SkipRegion }
  | { type: "RESET" };
