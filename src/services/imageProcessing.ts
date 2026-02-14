/**
 * Image processing service.
 *
 * Handles perspective correction (warp), thresholding, and other
 * pixel-level operations needed between capture and trace stages.
 *
 * Uses OpenCV when available, falls back to Canvas API for basics.
 */

import { isOpenCVReady } from './opencv';
import type { AdjustmentSettings } from '../context/PipelineContext';

// ── Perspective Warp ───────────────────────────────────────────────

/**
 * Given a source image (as data URL) and four source corners,
 * returns a new data URL with the region warped to a rectangle.
 */
export async function warpPerspective(
  srcDataUrl: string,
  srcCorners: { x: number; y: number }[],
  outputWidth: number,
  outputHeight: number,
): Promise<string> {
  if (!isOpenCVReady()) {
    // Without OpenCV, just return the original
    return srcDataUrl;
  }

  const cv = window.cv;
  const img = await loadImage(srcDataUrl);

  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0);

  const src = cv.imread(canvas);
  const dst = new cv.Mat();

  const srcPts = cv.matFromArray(4, 1, cv.CV_32FC2, [
    srcCorners[0].x, srcCorners[0].y,
    srcCorners[1].x, srcCorners[1].y,
    srcCorners[2].x, srcCorners[2].y,
    srcCorners[3].x, srcCorners[3].y,
  ]);

  const dstPts = cv.matFromArray(4, 1, cv.CV_32FC2, [
    0, 0,
    outputWidth, 0,
    outputWidth, outputHeight,
    0, outputHeight,
  ]);

  const M = cv.getPerspectiveTransform(srcPts, dstPts);
  cv.warpPerspective(src, dst, M, new cv.Size(outputWidth, outputHeight));

  const outCanvas = document.createElement('canvas');
  cv.imshow(outCanvas, dst);
  const result = outCanvas.toDataURL('image/png');

  src.delete();
  dst.delete();
  srcPts.delete();
  dstPts.delete();
  M.delete();

  return result;
}

// ── Threshold / Binarize ───────────────────────────────────────────

/**
 * Apply adjustment settings to an image and return the processed data URL.
 * Works with or without OpenCV loaded.
 */
export async function applyAdjustments(
  srcDataUrl: string,
  settings: AdjustmentSettings,
): Promise<string> {
  const img = await loadImage(srcDataUrl);
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0);

  if (isOpenCVReady()) {
    return applyWithOpenCV(canvas, settings);
  }
  return applyWithCanvas(canvas, settings);
}

function applyWithOpenCV(
  canvas: HTMLCanvasElement,
  settings: AdjustmentSettings,
): string {
  const cv = window.cv;
  const src = cv.imread(canvas);
  const gray = new cv.Mat();
  const dst = new cv.Mat();

  cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);

  // Optional blur
  if (settings.blur > 0) {
    const ksize = settings.blur * 2 + 1; // must be odd
    cv.GaussianBlur(gray, gray, new cv.Size(ksize, ksize), 0);
  }

  // Binary threshold
  const threshType = settings.invert
    ? cv.THRESH_BINARY_INV
    : cv.THRESH_BINARY;
  cv.threshold(gray, dst, settings.threshold, 255, threshType);

  const outCanvas = document.createElement('canvas');
  cv.imshow(outCanvas, dst);
  const result = outCanvas.toDataURL('image/png');

  src.delete();
  gray.delete();
  dst.delete();

  return result;
}

function applyWithCanvas(
  canvas: HTMLCanvasElement,
  settings: AdjustmentSettings,
): string {
  const ctx = canvas.getContext('2d')!;
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;

  for (let i = 0; i < data.length; i += 4) {
    // Convert to grayscale
    const gray = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;

    // Apply threshold
    let val = gray >= settings.threshold ? 255 : 0;
    if (settings.invert) val = 255 - val;

    data[i] = val;
    data[i + 1] = val;
    data[i + 2] = val;
    // alpha stays 255
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas.toDataURL('image/png');
}

// ── Helpers ────────────────────────────────────────────────────────

function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = dataUrl;
  });
}
