import { useState, useEffect, useRef } from 'react';
import { Box, Button, Typography, Slider, Switch, FormControlLabel, Paper } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { usePipeline } from '../context/PipelineContext';
import { applyAdjustments } from '../services/imageProcessing';

const Adjustment = () => {
  const navigate = useNavigate();
  const { state, updateAdjustment, setProcessedImage } = usePipeline();
  const { rawImage, adjustmentSettings, processedImageDataUrl } = state;

  const [showOriginal, setShowOriginal] = useState(true);
  const [processing, setProcessing] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Redirect if no captured image
  useEffect(() => {
    if (!rawImage) {
      navigate('/capture');
    }
  }, [rawImage, navigate]);

  // Re-process whenever settings change (debounced)
  useEffect(() => {
    if (!rawImage) return;

    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      setProcessing(true);
      try {
        const result = await applyAdjustments(rawImage.dataUrl, adjustmentSettings);
        setProcessedImage(result);
      } catch (err) {
        console.error('Image processing failed:', err);
      } finally {
        setProcessing(false);
      }
    }, 150);

    return () => clearTimeout(debounceRef.current);
  }, [rawImage, adjustmentSettings, setProcessedImage]);

  if (!rawImage) return null;

  return (
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column', bgcolor: 'grey.100' }}>
      {/* Header */}
      <Box sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/capture')}>
          Back
        </Button>
        <Typography variant="h6" sx={{ flex: 1 }}>
          Image Adjustment
        </Typography>
      </Box>

      {/* Image preview area */}
      <Box sx={{ flex: 1, display: 'flex', gap: 2, p: 2, overflow: 'hidden' }}>
        {/* Original */}
        {showOriginal && (
          <Paper
            elevation={3}
            sx={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              bgcolor: 'white',
              overflow: 'hidden',
              position: 'relative',
            }}
          >
            <img
              src={rawImage.dataUrl}
              alt="Original"
              style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
            />
            <Typography
              variant="caption"
              sx={{
                position: 'absolute',
                top: 8,
                left: 8,
                bgcolor: 'rgba(0,0,0,0.5)',
                color: 'white',
                px: 1,
                py: 0.25,
                borderRadius: 1,
              }}
            >
              Original
            </Typography>
          </Paper>
        )}

        {/* Processed */}
        <Paper
          elevation={3}
          sx={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            bgcolor: 'white',
            overflow: 'hidden',
            position: 'relative',
          }}
        >
          {processedImageDataUrl ? (
            <img
              src={processedImageDataUrl}
              alt="Processed"
              style={{
                maxWidth: '100%',
                maxHeight: '100%',
                objectFit: 'contain',
                opacity: processing ? 0.5 : 1,
                transition: 'opacity 0.2s',
              }}
            />
          ) : (
            <Typography color="text.secondary">Processing...</Typography>
          )}
          <Typography
            variant="caption"
            sx={{
              position: 'absolute',
              top: 8,
              left: 8,
              bgcolor: 'rgba(0,0,0,0.5)',
              color: 'white',
              px: 1,
              py: 0.25,
              borderRadius: 1,
            }}
          >
            Processed
          </Typography>
        </Paper>
      </Box>

      {/* Controls */}
      <Box sx={{ p: 2, bgcolor: 'white' }}>
        <Box sx={{ mb: 2 }}>
          <Typography gutterBottom>
            Threshold: {adjustmentSettings.threshold}
          </Typography>
          <Slider
            value={adjustmentSettings.threshold}
            onChange={(_e, val) => updateAdjustment({ threshold: val as number })}
            min={0}
            max={255}
            valueLabelDisplay="auto"
          />
        </Box>

        <Box sx={{ mb: 2 }}>
          <Typography gutterBottom>
            Blur: {adjustmentSettings.blur}
          </Typography>
          <Slider
            value={adjustmentSettings.blur}
            onChange={(_e, val) => updateAdjustment({ blur: val as number })}
            min={0}
            max={10}
            step={1}
            valueLabelDisplay="auto"
          />
        </Box>

        <Box sx={{ display: 'flex', gap: 2, mb: 2, flexWrap: 'wrap' }}>
          <FormControlLabel
            control={
              <Switch
                checked={showOriginal}
                onChange={(e) => setShowOriginal(e.target.checked)}
              />
            }
            label="Show Original"
          />
          <FormControlLabel
            control={
              <Switch
                checked={adjustmentSettings.perspectiveCorrection}
                onChange={(e) =>
                  updateAdjustment({ perspectiveCorrection: e.target.checked })
                }
              />
            }
            label="Perspective Correction"
          />
          <FormControlLabel
            control={
              <Switch
                checked={adjustmentSettings.invert}
                onChange={(e) => updateAdjustment({ invert: e.target.checked })}
              />
            }
            label="Invert"
          />
        </Box>

        <Button
          variant="contained"
          fullWidth
          endIcon={<ArrowForwardIcon />}
          onClick={() => {
            navigate('/trace');
          }}
          disabled={!processedImageDataUrl}
        >
          Use This Image
        </Button>
      </Box>
    </Box>
  );
};

export default Adjustment;
