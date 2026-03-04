import { CANVAS_HEIGHT, CANVAS_WIDTH } from "@/constants";

/**
 * Compute source-crop parameters for "object-fit: cover" rendering.
 * Returns `{ sx, sy, sw, sh }` — the source rectangle to draw from.
 */
export function computeCoverCrop(
  srcW: number,
  srcH: number,
  destW: number,
  destH: number,
): { sx: number; sy: number; sw: number; sh: number } {
  if (!srcW || !srcH) return { sx: 0, sy: 0, sw: srcW, sh: srcH };

  const srcAspect = srcW / srcH;
  const destAspect = destW / destH;
  let sx = 0,
    sy = 0,
    sw = srcW,
    sh = srcH;

  if (destAspect > srcAspect) {
    // Destination is wider — crop top/bottom
    sh = srcW / destAspect;
    sy = (srcH - sh) / 2;
  } else {
    // Destination is taller — crop left/right
    sw = srcH * destAspect;
    sx = (srcW - sw) / 2;
  }

  return { sx, sy, sw, sh };
}

/**
 * Draw an image/video to a 2D canvas with "object-fit: cover" behaviour.
 */
export function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | HTMLVideoElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
): void {
  const srcW = "videoWidth" in img ? img.videoWidth : img.width;
  const srcH = "videoHeight" in img ? img.videoHeight : img.height;
  if (!srcW || !srcH) return;

  const { sx, sy, sw, sh } = computeCoverCrop(srcW, srcH, dw, dh);
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

/**
 * Render a single export frame (background + rounded video) to the given
 * 2D canvas context.
 */
export function renderExportFrame(
  ctx: CanvasRenderingContext2D,
  bgImg: HTMLImageElement | null,
  video: HTMLVideoElement,
  padding: number,
  rounding: number,
): void {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Background
  if (bgImg && bgImg.naturalWidth) {
    drawCover(ctx, bgImg, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  } else {
    ctx.fillStyle = "#1a1a2e";
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  // Video with rounding & padding
  if (video.readyState >= 2) {
    const vw = Math.max(1, CANVAS_WIDTH - 2 * padding);
    const vh = Math.max(1, CANVAS_HEIGHT - 2 * padding);

    ctx.save();
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(padding, padding, vw, vh, rounding);
    } else {
      ctx.rect(padding, padding, vw, vh);
    }
    ctx.clip();
    drawCover(ctx, video, padding, padding, vw, vh);
    ctx.restore();
  }
}
