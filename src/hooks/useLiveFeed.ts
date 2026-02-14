/**
 * useLiveFeed — drives the real-time camera → detection → overlay loop.
 *
 * Reads frames from a <video> element, runs ArUco detection,
 * draws the overlay on a <canvas>, and reports detected markers
 * back to the caller.
 *
 * The loop runs at up to the display refresh rate but throttles
 * detection to ~15 fps to keep the CPU reasonable on mobile.
 */

import { useRef, useEffect, useCallback, useState } from 'react';
import { detectMarkers, drawMarkerOverlay } from '../services/aruco';
import type { MarkerCorner } from '../context/PipelineContext';

interface UseLiveFeedOptions {
  /** Whether the detection loop should be running */
  enabled: boolean;
  /** Target detection fps (default 15) */
  detectionFps?: number;
}

interface UseLiveFeedReturn {
  /** Ref to attach to the <video> element */
  videoRef: React.RefObject<HTMLVideoElement | null>;
  /** Ref to attach to the overlay <canvas> element */
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  /** Currently detected markers (updated each detection frame) */
  markers: MarkerCorner[];
  /** Whether the camera stream is active */
  isStreaming: boolean;
  /** Start the camera */
  startCamera: () => Promise<void>;
  /** Stop the camera */
  stopCamera: () => void;
  /** Capture the current frame as a data URL */
  captureFrame: () => string | null;
}

export function useLiveFeed(options: UseLiveFeedOptions): UseLiveFeedReturn {
  const { enabled, detectionFps = 15 } = options;

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number>(0);
  const lastDetectRef = useRef<number>(0);
  const streamRef = useRef<MediaStream | null>(null);

  const [markers, setMarkers] = useState<MarkerCorner[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);

  const minDetectInterval = 1000 / detectionFps;

  // ── Camera control ─────────────────────────────────────────────

  const startCamera = useCallback(async () => {
    if (streamRef.current) return; // already running

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'environment',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setIsStreaming(true);
      }
    } catch (err) {
      console.error('Camera access failed:', err);
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsStreaming(false);
    setMarkers([]);
  }, []);

  // ── Frame capture ──────────────────────────────────────────────

  const captureFrame = useCallback((): string | null => {
    const video = videoRef.current;
    if (!video || video.readyState < 2) return null;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(video, 0, 0);

    return canvas.toDataURL('image/jpeg', 0.92);
  }, []);

  // ── Detection loop ─────────────────────────────────────────────

  useEffect(() => {
    if (!enabled || !isStreaming) return;

    const loop = (timestamp: number) => {
      const video = videoRef.current;
      const canvas = canvasRef.current;

      if (!video || !canvas || video.readyState < 2) {
        rafRef.current = requestAnimationFrame(loop);
        return;
      }

      // Sync canvas size to video
      if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
      }

      const ctx = canvas.getContext('2d')!;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Throttled marker detection
      if (timestamp - lastDetectRef.current >= minDetectInterval) {
        lastDetectRef.current = timestamp;

        // Read pixels from video into a temporary canvas for detection
        const tmpCanvas = document.createElement('canvas');
        tmpCanvas.width = video.videoWidth;
        tmpCanvas.height = video.videoHeight;
        const tmpCtx = tmpCanvas.getContext('2d')!;
        tmpCtx.drawImage(video, 0, 0);
        const imageData = tmpCtx.getImageData(0, 0, tmpCanvas.width, tmpCanvas.height);

        const detected = detectMarkers(imageData);
        setMarkers(detected);
      }

      // Always draw the latest overlay (even between detection frames)
      // so the UI stays responsive
      drawMarkerOverlay(ctx, markers);

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafRef.current);
    };
    // We intentionally use `markers` in the draw call but don't want it
    // to restart the loop — the loop updates markers internally.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, isStreaming, minDetectInterval]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cancelAnimationFrame(rafRef.current);
      stopCamera();
    };
  }, [stopCamera]);

  return {
    videoRef,
    canvasRef,
    markers,
    isStreaming,
    startCamera,
    stopCamera,
    captureFrame,
  };
}
