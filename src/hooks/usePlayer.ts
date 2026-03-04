import { PlaybackTimeContext } from "@/context/PlaybackTimeContext";
import { PlayerConfigContext } from "@/context/PlayerConfigContext";
import { PlayerDispatchContext } from "@/context/PlayerDispatchContext";
import type { PlaybackTime, PlayerAction, PlayerConfig } from "@/types";
import type { Dispatch, RefObject } from "react";
import { useContext } from "react";

function assertContext<T>(value: T | null, name: string): T {
  if (!value) {
    throw new Error(`${name} must be used within a PlayerProvider`);
  }
  return value;
}

/** Low-frequency config (everything except currentTime/duration). */
export function usePlayerConfig(): PlayerConfig {
  return assertContext(useContext(PlayerConfigContext), "usePlayerConfig");
}

/** High-frequency time context — only subscribe if you display time. */
export function usePlaybackTime(): PlaybackTime {
  return assertContext(useContext(PlaybackTimeContext), "usePlaybackTime");
}

/** Stable dispatch + videoRef — never causes re-renders. */
export function usePlayerDispatch(): {
  dispatch: Dispatch<PlayerAction>;
  videoRef: RefObject<HTMLVideoElement | null>;
} {
  return assertContext(useContext(PlayerDispatchContext), "usePlayerDispatch");
}

/**
 * Convenience hook that returns all three.
 * Prefer the individual hooks when possible to limit re-renders.
 */
export function usePlayer() {
  const config = usePlayerConfig();
  const time = usePlaybackTime();
  const { dispatch, videoRef } = usePlayerDispatch();
  return { config, time, dispatch, videoRef };
}
