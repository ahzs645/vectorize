import { useEffect, useState } from 'react';
import { Box, Button, Typography, IconButton, CircularProgress } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import PhotoLibraryIcon from '@mui/icons-material/PhotoLibrary';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CameraAltIcon from '@mui/icons-material/CameraAlt';
import { useLiveFeed } from '../hooks/useLiveFeed';
import { usePipeline } from '../context/PipelineContext';
import { loadOpenCV, isOpenCVReady } from '../services/opencv';

const Capture = () => {
  const navigate = useNavigate();
  const { captureImage, updateMarkers } = usePipeline();
  const [cvLoading, setCvLoading] = useState(!isOpenCVReady());
  const [cvError, setCvError] = useState<string | null>(null);

  const {
    videoRef,
    canvasRef,
    markers,
    isStreaming,
    startCamera,
    captureFrame,
  } = useLiveFeed({ enabled: true });

  // Start camera and load OpenCV on mount
  useEffect(() => {
    startCamera();

    loadOpenCV()
      .then(() => setCvLoading(false))
      .catch((err) => {
        setCvError(err.message);
        setCvLoading(false);
      });
  }, [startCamera]);

  // Push detected markers into pipeline state
  useEffect(() => {
    updateMarkers(markers);
  }, [markers, updateMarkers]);

  const hasAllMarkers = markers.length === 4;

  const handleCapture = () => {
    const dataUrl = captureFrame();
    if (!dataUrl) return;

    const video = videoRef.current;
    if (!video) return;

    captureImage(dataUrl, video.videoWidth, video.videoHeight);
    navigate('/adjust');
  };

  return (
    <Box sx={{ height: '100vh', position: 'relative', bgcolor: 'black', overflow: 'hidden' }}>
      {/* Live video feed */}
      <video
        ref={videoRef}
        playsInline
        muted
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
        }}
      />

      {/* Detection overlay canvas — sits on top of video */}
      <canvas
        ref={canvasRef}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          pointerEvents: 'none',
        }}
      />

      {/* UI overlay */}
      <Box
        sx={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          p: 2,
          pointerEvents: 'none',
          '& > *': { pointerEvents: 'auto' },
        }}
      >
        {/* Top bar */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <IconButton
            onClick={() => navigate('/')}
            sx={{ color: 'white', bgcolor: 'rgba(0,0,0,0.5)' }}
          >
            <ArrowBackIcon />
          </IconButton>

          {/* OpenCV loading indicator */}
          {cvLoading && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, bgcolor: 'rgba(0,0,0,0.5)', px: 1.5, py: 0.5, borderRadius: 2 }}>
              <CircularProgress size={16} sx={{ color: 'white' }} />
              <Typography variant="caption" sx={{ color: 'white' }}>
                Loading CV...
              </Typography>
            </Box>
          )}

          <IconButton
            onClick={() => navigate('/past-exports')}
            sx={{ color: 'white', bgcolor: 'rgba(0,0,0,0.5)' }}
          >
            <PhotoLibraryIcon />
          </IconButton>
        </Box>

        {/* Center status */}
        <Box sx={{ textAlign: 'center' }}>
          {cvError && (
            <Typography
              variant="body2"
              sx={{
                color: '#ff6b6b',
                bgcolor: 'rgba(0,0,0,0.7)',
                py: 0.5,
                px: 2,
                borderRadius: 2,
                display: 'inline-block',
                mb: 1,
              }}
            >
              OpenCV failed to load — marker detection unavailable
            </Typography>
          )}
          <Typography
            variant="h6"
            sx={{
              color: 'white',
              bgcolor: hasAllMarkers ? 'rgba(0,180,80,0.7)' : 'rgba(0,0,0,0.5)',
              py: 1,
              px: 2,
              borderRadius: 2,
              display: 'inline-block',
              transition: 'background-color 0.3s',
            }}
          >
            {!isStreaming
              ? 'Starting camera...'
              : hasAllMarkers
                ? `4/4 Markers Detected — Ready`
                : `${markers.length}/4 Markers Detected`}
          </Typography>
        </Box>

        {/* Bottom controls */}
        <Box sx={{ display: 'flex', justifyContent: 'center', mb: 4 }}>
          <Button
            variant="contained"
            size="large"
            onClick={handleCapture}
            disabled={!isStreaming}
            startIcon={<CameraAltIcon />}
            sx={{
              bgcolor: hasAllMarkers ? '#00b450' : 'white',
              color: hasAllMarkers ? 'white' : 'black',
              '&:hover': {
                bgcolor: hasAllMarkers ? '#009940' : 'grey.200',
              },
              transition: 'all 0.3s',
              px: 4,
              py: 1.5,
            }}
          >
            {hasAllMarkers ? 'Capture with Markers' : 'Capture Anyway'}
          </Button>
        </Box>
      </Box>
    </Box>
  );
};

export default Capture;
