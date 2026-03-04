import type { PlayerAction } from "@/types";
import { createContext, type Dispatch, type RefObject } from "react";

/**
 * Stable context: `dispatch` and `videoRef` never change identity.
 * Components that only need to fire actions (without reading state)
 * can consume this without re-rendering.
 */
export interface PlayerDispatchValue {
  dispatch: Dispatch<PlayerAction>;
  videoRef: RefObject<HTMLVideoElement | null>;
}

export const PlayerDispatchContext = createContext<PlayerDispatchValue | null>(
  null,
);
