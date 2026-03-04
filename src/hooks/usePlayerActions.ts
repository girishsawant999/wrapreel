import { useCallback, useRef } from "react";
import { usePlayer } from "./usePlayer";

export function usePlayerActions() {
  const { state, dispatch, videoRef } = usePlayer();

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

  const cancelExportRef = useRef<(() => void) | null>(null);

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

  const exportVideo = useCallback(async () => {
    // Export without affecting the visible played video in the main UI.
    const mainVideo = videoRef.current;
    if (!mainVideo) return;

    if (!mainVideo.paused) {
      mainVideo.pause();
      dispatch({ type: "PAUSE" });
    }

    dispatch({ type: "SET_EXPORTING", exporting: true });
    dispatch({ type: "SET_EXPORT_PROGRESS", progress: 0 });

    const CANVAS_W = 1920;
    const CANVAS_H = 1080;
    const canvas = document.createElement("canvas");
    canvas.width = CANVAS_W;
    canvas.height = CANVAS_H;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      dispatch({ type: "SET_EXPORTING", exporting: false });
      return;
    }

    // Load background image offscreen
    const bgImg = new Image();
    bgImg.crossOrigin = "anonymous";
    let bgLoaded = false;
    if (state.backgroundUrl) {
      bgImg.src = state.backgroundUrl;
      await new Promise<void>((resolve) => {
        bgImg.onload = () => {
          bgLoaded = true;
          resolve();
        };
        bgImg.onerror = () => resolve();
      });
    }

    // Clone video to play silently offscreen
    const hiddenVideo = document.createElement("video");
    hiddenVideo.crossOrigin = "anonymous";
    hiddenVideo.playsInline = true;

    // Use Web Audio API to route unmuted audio silently to our stream.
    hiddenVideo.muted = false;
    let sourceNode: MediaElementAudioSourceNode | null = null;
    let destNode: MediaStreamAudioDestinationNode | null = null;
    try {
      const AudioContextCtor =
        window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AudioContextCtor();
      destNode = audioCtx.createMediaStreamDestination();
      sourceNode = audioCtx.createMediaElementSource(hiddenVideo);
      sourceNode.connect(destNode);
    } catch (err) {
      console.warn("Web Audio API failed, fallback to muted video", err);
      hiddenVideo.muted = true;
    }

    if (state.videoUrl) {
      hiddenVideo.src = state.videoUrl;
      await new Promise<void>((resolve) => {
        hiddenVideo.onloadedmetadata = () => resolve();
        hiddenVideo.onerror = () => resolve();
      });
    }

    // Helper for object-fit: cover rendering
    const drawCover = (
      img: HTMLImageElement | HTMLVideoElement,
      dx: number,
      dy: number,
      dw: number,
      dh: number,
    ) => {
      const imgW = "videoWidth" in img ? img.videoWidth : img.width;
      const imgH = "videoHeight" in img ? img.videoHeight : img.height;
      if (!imgW || !imgH) return;

      const imgAspect = imgW / imgH;
      const boxAspect = dw / dh;
      let sx = 0,
        sy = 0,
        sw = imgW,
        sh = imgH;

      if (boxAspect > imgAspect) {
        sh = imgW / boxAspect;
        sy = (imgH - sh) / 2;
      } else {
        sw = imgH * boxAspect;
        sx = (imgW - sw) / 2;
      }
      ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
    };

    let isCancelled = false;
    let rAFId: number;

    const renderLoop = () => {
      if (isCancelled) return;

      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

      // Draw background
      if (bgLoaded && bgImg.naturalWidth) {
        drawCover(bgImg, 0, 0, CANVAS_W, CANVAS_H);
      } else {
        ctx.fillStyle = "#1a1a2e";
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      }

      // Draw video with rounding & padding
      if (hiddenVideo.readyState >= 2) {
        const padding = state.videoPadding;
        const rounding = state.videoRounding;
        const vw = Math.max(1, CANVAS_W - 2 * padding);
        const vh = Math.max(1, CANVAS_H - 2 * padding);

        ctx.save();
        ctx.beginPath();
        if (ctx.roundRect) {
          ctx.roundRect(padding, padding, vw, vh, rounding);
        } else {
          ctx.rect(padding, padding, vw, vh);
        }
        ctx.clip();

        drawCover(hiddenVideo, padding, padding, vw, vh);
        ctx.restore();
      }

      rAFId = requestAnimationFrame(renderLoop);
    };

    // Start drawing loop
    renderLoop();

    // Set up stream captures
    const stream = canvas.captureStream(30);

    if (destNode) {
      const audioTracks = destNode.stream.getAudioTracks();
      if (audioTracks.length > 0) {
        stream.addTrack(audioTracks[0]);
      }
    } else {
      const videoStream = (hiddenVideo as any).captureStream
        ? (hiddenVideo as any).captureStream()
        : (hiddenVideo as any).mozCaptureStream
          ? (hiddenVideo as any).mozCaptureStream()
          : null;

      if (videoStream) {
        const audioTracks = videoStream.getAudioTracks();
        if (audioTracks.length > 0) {
          stream.addTrack(audioTracks[0]);
        }
      }
    }

    const mimeTypesToTry = [
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm",
    ];
    let selectedMimeType = "video/webm";
    for (const mimeType of mimeTypesToTry) {
      if (MediaRecorder.isTypeSupported(mimeType)) {
        selectedMimeType = mimeType;
        break;
      }
    }

    const recorder = new MediaRecorder(stream, { mimeType: selectedMimeType });
    const chunks: Blob[] = [];

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    recorder.onstop = () => {
      dispatch({ type: "SET_EXPORTING", exporting: false });
      dispatch({ type: "SET_EXPORT_PROGRESS", progress: 0 });
      cancelExportRef.current = null;
      if (isCancelled) return;

      const blob = new Blob(chunks, { type: selectedMimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "exported-video.webm";
      a.click();
      URL.revokeObjectURL(url);
    };

    recorder.start();

    const duration = hiddenVideo.duration;

    const finishExport = () => {
      clearInterval(progressInterval);
      cancelAnimationFrame(rAFId);
      hiddenVideo.pause();

      if (recorder.state !== "inactive") {
        recorder.stop();
      }
    };

    const progressInterval = setInterval(() => {
      if (hiddenVideo.paused && !isCancelled) return;
      const progress = (hiddenVideo.currentTime / duration) * 100;
      dispatch({
        type: "SET_EXPORT_PROGRESS",
        progress: Math.min(progress, 100),
      });
    }, 100);

    cancelExportRef.current = () => {
      isCancelled = true;
      finishExport();
    };

    hiddenVideo.addEventListener(
      "ended",
      () => {
        finishExport();
      },
      { once: true },
    );

    // Initiate silent background run
    await hiddenVideo.play().catch(console.error);
  }, [dispatch, videoRef, state]);

  const cancelExport = useCallback(() => {
    if (cancelExportRef.current) {
      cancelExportRef.current();
    }
  }, []);

  const skipRegion = useCallback(
    (start: number, end: number, autoSeek: boolean = true) => {
      dispatch({ type: "SKIP_REGION", region: { start, end } });
      if (autoSeek) {
        seek(end);
      }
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
