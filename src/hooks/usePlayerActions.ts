import { startVideoExport } from "@/services/videoExporter";
import { useCallback, useRef } from "react";
import { usePlayerConfig, usePlayerDispatch } from "./usePlayer";

export function usePlayerActions() {
  const { dispatch, videoRef } = usePlayerDispatch();
  const config = usePlayerConfig();
  const cancelExportRef = useRef<(() => void) | null>(null);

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
      if (video) video.currentTime = time;
      dispatch({ type: "SEEK", time });
    },
    [dispatch, videoRef],
  );

  const setSpeed = useCallback(
    (speed: number) => {
      const video = videoRef.current;
      if (video) video.playbackRate = speed;
      dispatch({ type: "SET_SPEED", speed });
    },
    [dispatch, videoRef],
  );

  const setVolume = useCallback(
    (volume: number) => {
      const video = videoRef.current;
      if (video) video.volume = volume;
      dispatch({ type: "SET_VOLUME", volume });
    },
    [dispatch, videoRef],
  );

  const exportVideo = useCallback(() => {
    const mainVideo = videoRef.current;
    if (!mainVideo || !config.videoUrl) return;

    if (!mainVideo.paused) {
      mainVideo.pause();
      dispatch({ type: "PAUSE" });
    }

    const cancel = startVideoExport({
      videoUrl: config.videoUrl,
      backgroundUrl: config.backgroundUrl,
      videoPadding: config.videoPadding,
      videoRounding: config.videoRounding,
      skippedRegions: config.skippedRegions,
      projectTitle: config.projectTitle,
      dispatch,
    });

    cancelExportRef.current = cancel;
  }, [
    dispatch,
    videoRef,
    config.videoUrl,
    config.backgroundUrl,
    config.videoPadding,
    config.videoRounding,
    config.skippedRegions,
    config.projectTitle,
  ]);

  const cancelExport = useCallback(() => {
    cancelExportRef.current?.();
    cancelExportRef.current = null;
  }, []);

  const skipRegion = useCallback(
    (start: number, end: number, autoSeek = true) => {
      dispatch({ type: "SKIP_REGION", region: { start, end } });
      if (autoSeek) seek(end);
    },
    [dispatch, seek],
  );

  const unskipRegion = useCallback(
    (start: number, end: number) => {
      dispatch({ type: "UNSKIP_REGION", region: { start, end } });
    },
    [dispatch],
  );

  return {
    play,
    pause,
    togglePlay,
    seek,
    setSpeed,
    setVolume,
    exportVideo,
    cancelExport,
    skipRegion,
    unskipRegion,
  };
}
