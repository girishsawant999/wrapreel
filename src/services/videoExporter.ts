import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  EXPORT_FPS,
  EXPORT_MIME_TYPES,
  EXPORT_PROGRESS_INTERVAL_MS,
} from "@/constants";
import type { PlayerAction, SkipRegion } from "@/types";
import { renderExportFrame } from "@/utils/canvasRendering";
import { totalSkippedDuration } from "@/utils/regions";
import type { Dispatch } from "react";

export interface ExportConfig {
  videoUrl: string;
  backgroundUrl: string | null;
  videoPadding: number;
  videoRounding: number;
  skippedRegions: SkipRegion[];
  dispatch: Dispatch<PlayerAction>;
  projectTitle: string;
}

/**
 * Self-contained video export pipeline.
 * Returns a cancel function. On success, downloads the resulting file.
 */
export function startVideoExport(cfg: ExportConfig): () => void {
  const {
    videoUrl,
    backgroundUrl,
    videoPadding,
    videoRounding,
    skippedRegions,
    dispatch,
    projectTitle,
  } = cfg;

  let isCancelled = false;
  let rAFId = 0;
  let progressInterval: ReturnType<typeof setInterval> | null = null;
  let hiddenVideo: HTMLVideoElement | null = null;
  let recorder: MediaRecorder | null = null;
  let audioCtx: AudioContext | null = null;
  let timeUpdateHandler: (() => void) | null = null;
  let endedHandler: (() => void) | null = null;

  const cleanup = (cancelled = true) => {
    isCancelled = cancelled;
    cancelAnimationFrame(rAFId);
    if (progressInterval) clearInterval(progressInterval);
    if (hiddenVideo) {
      if (timeUpdateHandler)
        hiddenVideo.removeEventListener("timeupdate", timeUpdateHandler);
      if (endedHandler) hiddenVideo.removeEventListener("ended", endedHandler);
      hiddenVideo.pause();
      hiddenVideo.src = "";
    }
    if (recorder && recorder.state !== "inactive") recorder.stop();
    if (audioCtx) audioCtx.close().catch(() => undefined);
    if (cancelled) {
      dispatch({ type: "SET_EXPORTING", exporting: false });
      dispatch({ type: "SET_EXPORT_PROGRESS", progress: 0 });
    }
  };

  // Run the async pipeline
  (async () => {
    try {
      dispatch({ type: "SET_EXPORTING", exporting: true });
      dispatch({ type: "SET_EXPORT_PROGRESS", progress: 0 });

      // Setup offscreen canvas
      const canvas = document.createElement("canvas");
      canvas.width = CANVAS_WIDTH;
      canvas.height = CANVAS_HEIGHT;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        dispatch({ type: "SET_EXPORTING", exporting: false });
        return;
      }

      // Load background image
      let bgImg: HTMLImageElement | null = null;
      if (backgroundUrl) {
        bgImg = await new Promise<HTMLImageElement | null>((resolve) => {
          const img = new Image();
          img.crossOrigin = "anonymous";
          img.onload = () => resolve(img);
          img.onerror = () => resolve(null);
          img.src = backgroundUrl;
        });
      }

      // Create hidden video
      hiddenVideo = document.createElement("video");
      hiddenVideo.crossOrigin = "anonymous";
      hiddenVideo.playsInline = true;
      hiddenVideo.muted = false;

      // Web Audio routing (silent to speakers, captured to stream)
      let destNode: MediaStreamAudioDestinationNode | null = null;
      try {
        const AudioCtor = window.AudioContext || window.webkitAudioContext;
        audioCtx = new AudioCtor();
        destNode = audioCtx.createMediaStreamDestination();
        const sourceNode = audioCtx.createMediaElementSource(hiddenVideo);
        sourceNode.connect(destNode);
      } catch (err) {
        console.warn("Web Audio API failed, fallback to muted video", err);
        hiddenVideo.muted = true;
      }

      hiddenVideo.src = videoUrl;
      await new Promise<void>((resolve) => {
        hiddenVideo.onloadedmetadata = () => resolve();
        hiddenVideo.onerror = () => resolve();
      });

      if (isCancelled) return;

      // Rendering loop
      let isSkipping = false;
      const renderLoop = () => {
        if (isCancelled) return;
        if (!isSkipping) {
          renderExportFrame(
            ctx,
            bgImg,
            hiddenVideo,
            videoPadding,
            videoRounding,
          );
        }
        rAFId = requestAnimationFrame(renderLoop);
      };
      renderLoop();

      // Setup stream capture
      const stream = canvas.captureStream(EXPORT_FPS);

      if (destNode) {
        const audioTracks = destNode.stream.getAudioTracks();
        if (audioTracks.length > 0) stream.addTrack(audioTracks[0]);
      } else {
        try {
          const videoStream = hiddenVideo.captureStream();
          const audioTracks = videoStream.getAudioTracks();
          if (audioTracks.length > 0) stream.addTrack(audioTracks[0]);
        } catch {
          // No audio fallback
        }
      }

      // Select best supported MIME type
      let selectedMimeType = "video/webm";
      for (const mimeType of EXPORT_MIME_TYPES) {
        if (MediaRecorder.isTypeSupported(mimeType)) {
          selectedMimeType = mimeType;
          break;
        }
      }

      recorder = new MediaRecorder(stream, {
        mimeType: selectedMimeType,
      });
      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = () => {
        dispatch({ type: "SET_EXPORTING", exporting: false });
        dispatch({ type: "SET_EXPORT_PROGRESS", progress: 0 });
        if (isCancelled) return;

        const blob = new Blob(chunks, { type: selectedMimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        const safeName =
          projectTitle
            .replaceAll(/[^a-zA-Z0-9_\- ]/g, "")
            .trim()
            .replaceAll(/\s+/g, "-") || "exported-video";
        a.download = `${safeName}.webm`;
        a.click();
        URL.revokeObjectURL(url);
      };

      recorder.start();

      const duration = hiddenVideo.duration;
      const sortedRegions = [...skippedRegions].sort(
        (a, b) => a.start - b.start,
      );
      const totalSkipped = totalSkippedDuration(sortedRegions);

      const finishExport = () => {
        cleanup(false);
        if (hiddenVideo) hiddenVideo.pause();
        if (recorder && recorder.state !== "inactive") recorder.stop();
      };

      // Handle skip regions during export
      timeUpdateHandler = () => {
        if (isCancelled || isSkipping) return;
        const ct = hiddenVideo.currentTime;
        const hit = sortedRegions.find((r) => ct >= r.start && ct < r.end);
        if (hit) {
          isSkipping = true;
          if (recorder && recorder.state === "recording") recorder.pause();
          if (hit.end >= duration) {
            finishExport();
            return;
          }
          hiddenVideo.currentTime = hit.end;
          hiddenVideo.addEventListener(
            "seeked",
            () => {
              if (!isCancelled && recorder && recorder.state === "paused")
                recorder.resume();
              isSkipping = false;
            },
            { once: true },
          );
        }
      };
      hiddenVideo.addEventListener("timeupdate", timeUpdateHandler);

      // Progress tracking
      progressInterval = setInterval(() => {
        if (hiddenVideo.paused && !isCancelled) return;
        const skippedSoFar = sortedRegions
          .filter((r) => r.end <= hiddenVideo.currentTime)
          .reduce((sum, r) => sum + (r.end - r.start), 0);
        const effectiveCurrent = hiddenVideo.currentTime - skippedSoFar;
        const effectiveDuration = duration - totalSkipped;
        const progress =
          effectiveDuration > 0
            ? (effectiveCurrent / effectiveDuration) * 100
            : 100;
        dispatch({
          type: "SET_EXPORT_PROGRESS",
          progress: Math.min(progress, 100),
        });
      }, EXPORT_PROGRESS_INTERVAL_MS);

      endedHandler = () => finishExport();
      hiddenVideo.addEventListener("ended", endedHandler, { once: true });

      await hiddenVideo.play().catch(console.error);
    } catch (err) {
      console.error("Export failed:", err);
      dispatch({ type: "SET_EXPORTING", exporting: false });
      dispatch({ type: "SET_EXPORT_PROGRESS", progress: 0 });
    }
  })();

  return () => cleanup(true);
}
