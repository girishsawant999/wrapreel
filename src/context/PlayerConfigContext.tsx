import type { PlayerConfig } from "@/types";
import { createContext } from "react";

/**
 * Low-frequency context: everything except playback time.
 * Changes only on explicit user actions (load files, toggle play,
 * change settings, etc.). Safe for all components to consume.
 */
export const PlayerConfigContext = createContext<PlayerConfig | null>(null);
