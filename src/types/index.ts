// ── Word-level transcript types ─────────────────────────────────────────────

export interface Word {
  text: string;
  start: number;
  end: number;
  type: "word" | "punctuation" | "spacing";
}

export interface Transcript {
  text: string;
  words: Word[];
}

// ── Playback time (high-frequency — changes every frame) ────────────────────

export interface PlaybackTime {
  currentTime: number;
  duration: number;
}

// ── Player config (low-frequency — changes on user action) ──────────────────

export interface SkipRegion {
  start: number;
  end: number;
}

export interface PlayerConfig {
  isPlaying: boolean;
  speed: number;
  volume: number;
  transcript: Transcript | null;
  videoPadding: number;
  videoRounding: number;
  /** Filename only — no File objects in state */
  videoFileName: string | null;
  backgroundFileName: string | null;
  videoUrl: string | null;
  backgroundUrl: string | null;
  exporting: boolean;
  exportProgress: number;
  skippedRegions: SkipRegion[];
  projectTitle: string;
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
  | { type: "LOAD_VIDEO"; fileName: string; url: string }
  | { type: "LOAD_BACKGROUND"; fileName: string; url: string }
  | {
      type: "LOAD_DEFAULTS";
      videoUrl: string;
      backgroundUrl: string;
      transcript: Transcript;
    }
  | { type: "SET_VIDEO_PADDING"; padding: number }
  | { type: "SET_VIDEO_ROUNDING"; rounding: number }
  | { type: "SET_EXPORTING"; exporting: boolean }
  | { type: "SET_EXPORT_PROGRESS"; progress: number }
  | { type: "SKIP_REGION"; region: SkipRegion }
  | { type: "UNSKIP_REGION"; region: SkipRegion }
  | { type: "SET_PROJECT_TITLE"; title: string }
  | { type: "RESET" };
