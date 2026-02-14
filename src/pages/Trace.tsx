import { useEffect } from 'react';
import { Box, Button, Typography, Paper, IconButton, Tooltip } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AutoFixHighIcon from '@mui/icons-material/AutoFixHigh';
import UndoIcon from '@mui/icons-material/Undo';
import RedoIcon from '@mui/icons-material/Redo';
import PreviewIcon from '@mui/icons-material/Preview';
import { usePipeline } from '../context/PipelineContext';

const Trace = () => {
  const navigate = useNavigate();
  const { state } = usePipeline();
  const { processedImageDataUrl, vectorPaths } = state;

  // Redirect if no processed image
  useEffect(() => {
    if (!processedImageDataUrl) {
      navigate('/adjust');
    }
  }, [processedImageDataUrl, navigate]);

  if (!processedImageDataUrl) return null;

  return (
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column', bgcolor: 'grey.100' }}>
      {/* Header */}
      <Box sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 2, bgcolor: 'white' }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/adjust')}>
          Back
        </Button>
        <Typography variant="h6" sx={{ flex: 1 }}>
          Trace Conversion
        </Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Tooltip title="Undo">
            <span>
              <IconButton disabled>
                <UndoIcon />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title="Redo">
            <span>
              <IconButton disabled>
                <RedoIcon />
              </IconButton>
            </span>
          </Tooltip>
        </Box>
      </Box>

      {/* Main content */}
      <Box sx={{ flex: 1, display: 'flex', gap: 2, p: 2, overflow: 'hidden' }}>
        {/* Image with trace overlay */}
        <Paper
          elevation={3}
          sx={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            bgcolor: 'white',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <img
            src={processedImageDataUrl}
            alt="Processed"
            style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', opacity: 0.4 }}
          />
          {/* SVG overlay for traced paths */}
          {vectorPaths.length > 0 && (
            <svg
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                pointerEvents: 'none',
              }}
              viewBox={`0 0 ${state.rawImage?.width ?? 100} ${state.rawImage?.height ?? 100}`}
              preserveAspectRatio="xMidYMid meet"
            >
              {vectorPaths.map((p) => (
                <path
                  key={p.id}
                  d={p.d}
                  stroke={p.stroke}
                  strokeWidth={p.strokeWidth}
                  fill="none"
                />
              ))}
            </svg>
          )}
          {vectorPaths.length === 0 && (
            <Typography
              color="text.secondary"
              sx={{ position: 'absolute', bottom: 16 }}
            >
              Click "Auto-Detect Lines" to begin tracing
            </Typography>
          )}
        </Paper>

        {/* Controls panel */}
        <Paper
          elevation={3}
          sx={{
            width: 300,
            p: 2,
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
          }}
        >
          <Typography variant="h6">Controls</Typography>

          <Button variant="outlined" startIcon={<AutoFixHighIcon />} fullWidth>
            Auto-Detect Lines
          </Button>

          <Box sx={{ flex: 1 }}>
            <Typography variant="subtitle2" gutterBottom>
              Line Detection Settings
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {vectorPaths.length} paths detected
            </Typography>
          </Box>

          <Button
            variant="contained"
            startIcon={<PreviewIcon />}
            fullWidth
            onClick={() => navigate('/preview')}
          >
            Preview Vector
          </Button>
        </Paper>
      </Box>
    </Box>
  );
};

export default Trace;
