/**
 * ArUco marker detection service.
 *
 * Wraps OpenCV's ArUco module to detect fiducial markers in camera
 * frames.  Designed to run per-frame from a requestAnimationFrame loop.
 */

import type { MarkerCorner } from '../context/PipelineContext';
import { isOpenCVReady } from './opencv';

/**
 * Detect ArUco markers in an RGBA ImageData buffer.
 *
 * Returns an array of detected markers, each with its integer id
 * and the four corner coordinates (in image-pixel space).
 *
 * Falls back to a no-op when OpenCV isn't loaded yet.
 */
export function detectMarkers(imageData: ImageData): MarkerCorner[] {
  if (!isOpenCVReady()) return [];

  const cv = window.cv;
  const src = cv.matFromImageData(imageData);
  const gray = new cv.Mat();
  cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);

  const corners = new cv.MatVector();
  const ids = new cv.Mat();
  const dictionary = cv.getPredefinedDictionary(cv.DICT_4X4_50);
  const parameters = new cv.DetectorParameters();

  try {
    cv.detectMarkers(gray, dictionary, corners, ids, parameters);

    const detected: MarkerCorner[] = [];
    for (let i = 0; i < ids.rows; i++) {
      const id = ids.intAt(i, 0);
      const cornerMat = corners.get(i);
      const pts: { x: number; y: number }[] = [];
      for (let j = 0; j < 4; j++) {
        pts.push({
          x: cornerMat.floatAt(0, j * 2),
          y: cornerMat.floatAt(0, j * 2 + 1),
        });
      }
      detected.push({ id, corners: pts });
    }
    return detected;
  } finally {
    src.delete();
    gray.delete();
    corners.delete();
    ids.delete();
  }
}

/**
 * Draw detected marker outlines and IDs onto a 2D canvas context.
 * This is the live-feed overlay — called every frame.
 */
export function drawMarkerOverlay(
  ctx: CanvasRenderingContext2D,
  markers: MarkerCorner[],
) {
  ctx.save();
  ctx.lineWidth = 3;
  ctx.font = '14px monospace';

  for (const marker of markers) {
    const { corners, id } = marker;

    // Draw quad outline
    ctx.strokeStyle = '#00ff88';
    ctx.beginPath();
    ctx.moveTo(corners[0].x, corners[0].y);
    for (let i = 1; i < corners.length; i++) {
      ctx.lineTo(corners[i].x, corners[i].y);
    }
    ctx.closePath();
    ctx.stroke();

    // Draw corner dots
    ctx.fillStyle = '#00ff88';
    for (const pt of corners) {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw ID label
    const cx = corners.reduce((s, p) => s + p.x, 0) / 4;
    const cy = corners.reduce((s, p) => s + p.y, 0) / 4;
    ctx.fillStyle = '#000';
    ctx.fillRect(cx - 12, cy - 10, 24, 16);
    ctx.fillStyle = '#00ff88';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${id}`, cx, cy);
  }

  ctx.restore();
}

/**
 * Given exactly 4 detected markers, compute the perspective-corrected
 * region.  Returns the four source corners sorted by marker ID
 * (top-left=0, top-right=1, bottom-right=2, bottom-left=3).
 *
 * Returns null if we don't have exactly 4 markers with IDs 0–3.
 */
export function getSortedCorners(
  markers: MarkerCorner[],
): { x: number; y: number }[] | null {
  if (markers.length !== 4) return null;

  const byId = new Map(markers.map((m) => [m.id, m]));

  // We expect marker IDs 0, 1, 2, 3 at TL, TR, BR, BL respectively.
  // Use the inner corner of each marker (the corner closest to center).
  if (!byId.has(0) || !byId.has(1) || !byId.has(2) || !byId.has(3)) {
    return null;
  }

  // Inner corners: marker 0 → corner[2], marker 1 → corner[3],
  // marker 2 → corner[0], marker 3 → corner[1]
  return [
    byId.get(0)!.corners[2], // top-left inner
    byId.get(1)!.corners[3], // top-right inner
    byId.get(2)!.corners[0], // bottom-right inner
    byId.get(3)!.corners[1], // bottom-left inner
  ];
}
