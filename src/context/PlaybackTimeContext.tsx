import type { PlaybackTime } from "@/types";
import { createContext } from "react";

/**
 * High-frequency context: only `currentTime` and `duration`.
 * Updated at a throttled rate (~20 fps) during playback.
 * Only components that display time (PlaybackControls, TranscriptSidebar)
 * should consume this.
 */
export const PlaybackTimeContext = createContext<PlaybackTime | null>(null);
