import { createContext, useContext, useReducer, useCallback, type ReactNode } from 'react';

// ── Types ──────────────────────────────────────────────────────────

export interface MarkerCorner {
  id: number;
  corners: { x: number; y: number }[];
}

export interface PipelineImage {
  /** Raw data URL from camera capture */
  dataUrl: string;
  width: number;
  height: number;
}

export interface AdjustmentSettings {
  threshold: number;
  perspectiveCorrection: boolean;
  invert: boolean;
  blur: number;
}

export interface VectorPath {
  id: string;
  d: string; // SVG path data
  stroke: string;
  strokeWidth: number;
}

export type PipelineStage =
  | 'idle'
  | 'capturing'
  | 'adjusting'
  | 'tracing'
  | 'previewing'
  | 'exporting';

export interface PipelineState {
  stage: PipelineStage;

  // Capture stage
  rawImage: PipelineImage | null;
  detectedMarkers: MarkerCorner[];
  markerDetectionActive: boolean;

  // Adjustment stage
  adjustmentSettings: AdjustmentSettings;
  processedImageDataUrl: string | null;

  // Trace stage
  vectorPaths: VectorPath[];

  // Export
  exportFormat: 'svg' | 'pdf' | 'png';
  projectName: string;
}

// ── Actions ────────────────────────────────────────────────────────

type PipelineAction =
  | { type: 'SET_STAGE'; stage: PipelineStage }
  | { type: 'SET_RAW_IMAGE'; image: PipelineImage }
  | { type: 'SET_DETECTED_MARKERS'; markers: MarkerCorner[] }
  | { type: 'SET_MARKER_DETECTION_ACTIVE'; active: boolean }
  | { type: 'UPDATE_ADJUSTMENT'; settings: Partial<AdjustmentSettings> }
  | { type: 'SET_PROCESSED_IMAGE'; dataUrl: string }
  | { type: 'SET_VECTOR_PATHS'; paths: VectorPath[] }
  | { type: 'SET_EXPORT_FORMAT'; format: 'svg' | 'pdf' | 'png' }
  | { type: 'SET_PROJECT_NAME'; name: string }
  | { type: 'RESET' };

// ── Initial State ──────────────────────────────────────────────────

const initialState: PipelineState = {
  stage: 'idle',
  rawImage: null,
  detectedMarkers: [],
  markerDetectionActive: false,
  adjustmentSettings: {
    threshold: 128,
    perspectiveCorrection: true,
    invert: false,
    blur: 0,
  },
  processedImageDataUrl: null,
  vectorPaths: [],
  exportFormat: 'svg',
  projectName: 'Untitled',
};

// ── Reducer ────────────────────────────────────────────────────────

function pipelineReducer(state: PipelineState, action: PipelineAction): PipelineState {
  switch (action.type) {
    case 'SET_STAGE':
      return { ...state, stage: action.stage };
    case 'SET_RAW_IMAGE':
      return { ...state, rawImage: action.image };
    case 'SET_DETECTED_MARKERS':
      return { ...state, detectedMarkers: action.markers };
    case 'SET_MARKER_DETECTION_ACTIVE':
      return { ...state, markerDetectionActive: action.active };
    case 'UPDATE_ADJUSTMENT':
      return {
        ...state,
        adjustmentSettings: { ...state.adjustmentSettings, ...action.settings },
      };
    case 'SET_PROCESSED_IMAGE':
      return { ...state, processedImageDataUrl: action.dataUrl };
    case 'SET_VECTOR_PATHS':
      return { ...state, vectorPaths: action.paths };
    case 'SET_EXPORT_FORMAT':
      return { ...state, exportFormat: action.format };
    case 'SET_PROJECT_NAME':
      return { ...state, projectName: action.name };
    case 'RESET':
      return initialState;
    default:
      return state;
  }
}

// ── Context ────────────────────────────────────────────────────────

interface PipelineContextValue {
  state: PipelineState;
  dispatch: React.Dispatch<PipelineAction>;

  // Convenience actions
  captureImage: (dataUrl: string, width: number, height: number) => void;
  updateMarkers: (markers: MarkerCorner[]) => void;
  updateAdjustment: (settings: Partial<AdjustmentSettings>) => void;
  setProcessedImage: (dataUrl: string) => void;
  setVectorPaths: (paths: VectorPath[]) => void;
  resetPipeline: () => void;
}

const PipelineContext = createContext<PipelineContextValue | null>(null);

// ── Provider ───────────────────────────────────────────────────────

export function PipelineProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(pipelineReducer, initialState);

  const captureImage = useCallback(
    (dataUrl: string, width: number, height: number) => {
      dispatch({ type: 'SET_RAW_IMAGE', image: { dataUrl, width, height } });
      dispatch({ type: 'SET_STAGE', stage: 'adjusting' });
    },
    [],
  );

  const updateMarkers = useCallback(
    (markers: MarkerCorner[]) => {
      dispatch({ type: 'SET_DETECTED_MARKERS', markers });
    },
    [],
  );

  const updateAdjustment = useCallback(
    (settings: Partial<AdjustmentSettings>) => {
      dispatch({ type: 'UPDATE_ADJUSTMENT', settings });
    },
    [],
  );

  const setProcessedImage = useCallback(
    (dataUrl: string) => {
      dispatch({ type: 'SET_PROCESSED_IMAGE', dataUrl });
    },
    [],
  );

  const setVectorPaths = useCallback(
    (paths: VectorPath[]) => {
      dispatch({ type: 'SET_VECTOR_PATHS', paths });
    },
    [],
  );

  const resetPipeline = useCallback(() => {
    dispatch({ type: 'RESET' });
  }, []);

  return (
    <PipelineContext.Provider
      value={{
        state,
        dispatch,
        captureImage,
        updateMarkers,
        updateAdjustment,
        setProcessedImage,
        setVectorPaths,
        resetPipeline,
      }}
    >
      {children}
    </PipelineContext.Provider>
  );
}

// ── Hook ───────────────────────────────────────────────────────────

export function usePipeline(): PipelineContextValue {
  const ctx = useContext(PipelineContext);
  if (!ctx) {
    throw new Error('usePipeline must be used within a PipelineProvider');
  }
  return ctx;
}
