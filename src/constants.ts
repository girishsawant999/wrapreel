// ── Canvas dimensions ─────────────────────────────────────────────────────
export const CANVAS_WIDTH = 1920;
export const CANVAS_HEIGHT = 1080;

// ── Playback speed presets ────────────────────────────────────────────────
export const PLAYBACK_SPEEDS = [0.5, 1, 1.5, 2] as const;

// ── Default video settings ────────────────────────────────────────────────
export const DEFAULT_VIDEO_PADDING = 80;
export const DEFAULT_VIDEO_ROUNDING = 24;

// ── Time sync throttle (ms) ──────────────────────────────────────────────
/** How often (ms) the canvas compositor syncs currentTime into React state */
export const TIME_SYNC_INTERVAL_MS = 50;

// ── Export ────────────────────────────────────────────────────────────────
export const EXPORT_FPS = 30;
export const EXPORT_PROGRESS_INTERVAL_MS = 100;
export const EXPORT_MIME_TYPES = [
  "video/webm;codecs=vp9,opus",
  "video/webm;codecs=vp8,opus",
  "video/webm",
] as const;
