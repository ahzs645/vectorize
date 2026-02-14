import { useState, useEffect } from 'react';
import { Box, Button, Typography, Paper, IconButton, Tooltip } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import EditIcon from '@mui/icons-material/Edit';
import DownloadIcon from '@mui/icons-material/Download';
import ShareIcon from '@mui/icons-material/Share';
import { usePipeline } from '../context/PipelineContext';

const Preview = () => {
  const navigate = useNavigate();
  const [isEditing, setIsEditing] = useState(false);
  const { state } = usePipeline();
  const { vectorPaths, rawImage, processedImageDataUrl } = state;

  // Redirect if no data
  useEffect(() => {
    if (!processedImageDataUrl) {
      navigate('/trace');
    }
  }, [processedImageDataUrl, navigate]);

  if (!processedImageDataUrl) return null;

  const viewBox = `0 0 ${rawImage?.width ?? 100} ${rawImage?.height ?? 100}`;

  return (
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column', bgcolor: 'grey.100' }}>
      {/* Header */}
      <Box sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 2, bgcolor: 'white' }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/trace')}>
          Back
        </Button>
        <Typography variant="h6" sx={{ flex: 1 }}>
          Vector Preview
        </Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Tooltip title={isEditing ? 'Exit Edit Mode' : 'Edit Vector'}>
            <IconButton
              color={isEditing ? 'primary' : 'default'}
              onClick={() => setIsEditing(!isEditing)}
            >
              <EditIcon />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {/* Main content */}
      <Box sx={{ flex: 1, display: 'flex', gap: 2, p: 2, overflow: 'hidden' }}>
        {/* Vector preview */}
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
          {vectorPaths.length > 0 ? (
            <svg
              style={{ width: '100%', height: '100%' }}
              viewBox={viewBox}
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
          ) : (
            <Typography color="text.secondary">
              No vector paths yet — go back to Trace and detect lines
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
          <Typography variant="h6">Export Options</Typography>

          <Button
            variant="outlined"
            startIcon={<DownloadIcon />}
            fullWidth
            onClick={() => navigate('/export')}
          >
            Export Vector
          </Button>

          <Button variant="outlined" startIcon={<ShareIcon />} fullWidth>
            Share
          </Button>

          {isEditing && (
            <Box sx={{ flex: 1 }}>
              <Typography variant="subtitle2" gutterBottom>
                Edit Tools
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Select paths to modify
              </Typography>
            </Box>
          )}
        </Paper>
      </Box>
    </Box>
  );
};

export default Preview;
