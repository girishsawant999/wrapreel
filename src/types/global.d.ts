// Extend vendor-specific APIs to avoid `any` casts

interface Window {
  webkitAudioContext: typeof AudioContext;
}

interface HTMLVideoElement {
  captureStream(frameRate?: number): MediaStream;
  mozCaptureStream(frameRate?: number): MediaStream;
}

interface CanvasRenderingContext2D {
  /** Supported in modern browsers; not yet in all TS DOM libs */
  roundRect(
    x: number,
    y: number,
    w: number,
    h: number,
    radii?: number | number[],
  ): void;
}
