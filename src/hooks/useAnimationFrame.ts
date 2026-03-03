import { useEffect, useRef } from "react";

/**
 * Calls `callback` on every animation frame. The callback receives
 * the current timestamp (from performance.now) so callers can do
 * time-based work like syncing video currentTime into React state.
 *
 * The loop automatically starts/stops when `active` changes.
 */
export function useAnimationFrame(
  callback: (time: number) => void,
  active: boolean,
) {
  const callbackRef = useRef(callback);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    if (!active) return;

    let rafId: number;

    const loop = (time: number) => {
      callbackRef.current(time);
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => cancelAnimationFrame(rafId);
  }, [active]);
}
