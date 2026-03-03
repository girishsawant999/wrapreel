import { useCallback } from "react";
import { usePlayer } from "./usePlayer";

export function usePlayerActions() {
  const { dispatch, videoRef } = usePlayer();

  const play = useCallback(() => {
    videoRef.current?.play();
    dispatch({ type: "PLAY" });
  }, [dispatch, videoRef]);

  const pause = useCallback(() => {
    videoRef.current?.pause();
    dispatch({ type: "PAUSE" });
  }, [dispatch, videoRef]);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play();
      dispatch({ type: "PLAY" });
    } else {
      video.pause();
      dispatch({ type: "PAUSE" });
    }
  }, [dispatch, videoRef]);

  const seek = useCallback(
    (time: number) => {
      const video = videoRef.current;
      if (video) {
        video.currentTime = time;
      }
      dispatch({ type: "SEEK", time });
    },
    [dispatch, videoRef],
  );

  const setSpeed = useCallback(
    (speed: number) => {
      const video = videoRef.current;
      if (video) {
        video.playbackRate = speed;
      }
      dispatch({ type: "SET_SPEED", speed });
    },
    [dispatch, videoRef],
  );

  const setVolume = useCallback(
    (volume: number) => {
      const video = videoRef.current;
      if (video) {
        video.volume = volume;
      }
      dispatch({ type: "SET_VOLUME", volume });
    },
    [dispatch, videoRef],
  );

  return { play, pause, togglePlay, seek, setSpeed, setVolume };
}
