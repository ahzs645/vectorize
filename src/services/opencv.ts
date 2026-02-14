/**
 * OpenCV.js service — handles loading the WASM build and exposes
 * a promise-based API so the rest of the app can `await opencvReady`
 * before calling any cv.* functions.
 *
 * We load from the official OpenCV.js CDN build rather than the npm
 * shim, which doesn't bundle the WASM correctly for browsers.
 */

// The OpenCV CDN build writes `cv` onto `window`.
declare global {
  interface Window {
    cv: any;
    Module: any;
  }
}

const OPENCV_CDN =
  'https://docs.opencv.org/4.9.0/opencv.js';

let loadPromise: Promise<any> | null = null;

/**
 * Load OpenCV.js once and return the `cv` namespace.
 * Safe to call multiple times — subsequent calls return the same promise.
 */
export function loadOpenCV(): Promise<any> {
  if (loadPromise) return loadPromise;

  loadPromise = new Promise((resolve, reject) => {
    // If already loaded (e.g. hot reload)
    if (window.cv && window.cv.Mat) {
      resolve(window.cv);
      return;
    }

    // OpenCV.js expects `Module.onRuntimeInitialized`
    window.Module = {
      onRuntimeInitialized() {
        resolve(window.cv);
      },
    };

    const script = document.createElement('script');
    script.src = OPENCV_CDN;
    script.async = true;
    script.onerror = () => {
      loadPromise = null;
      reject(new Error('Failed to load OpenCV.js from CDN'));
    };
    document.head.appendChild(script);
  });

  return loadPromise;
}

/**
 * Convenience: returns true if OpenCV is already loaded and ready.
 */
export function isOpenCVReady(): boolean {
  return !!(window.cv && window.cv.Mat);
}
