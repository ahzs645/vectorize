import { Box, Button, Container, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import CameraAltIcon from '@mui/icons-material/CameraAlt';
import HistoryIcon from '@mui/icons-material/History';

const Welcome = () => {
  const navigate = useNavigate();

  return (
    <Container maxWidth="md">
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          gap: 4,
          py: 8,
        }}
      >
        <Typography variant="h2" component="h1" gutterBottom align="center">
          Trace-to-Vector
        </Typography>
        
        <Typography variant="h5" component="h2" color="text.secondary" align="center" sx={{ mb: 4 }}>
          Transform your physical drawings into precise vector graphics using ArUco markers
        </Typography>

        <Box sx={{ display: 'flex', gap: 3, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Button
            variant="contained"
            size="large"
            startIcon={<CameraAltIcon />}
            onClick={() => navigate('/capture')}
            sx={{ px: 4, py: 1.5 }}
          >
            Get Started
          </Button>
          <Button
            variant="outlined"
            size="large"
            startIcon={<HistoryIcon />}
            onClick={() => navigate('/past-exports')}
            sx={{ px: 4, py: 1.5 }}
          >
            Past Exports
          </Button>
        </Box>

        <Box sx={{ mt: 8, width: '100%' }}>
          <Typography variant="h6" gutterBottom align="center">
            Recent Captures
          </Typography>
          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', flexWrap: 'wrap' }}>
            {[1, 2, 3, 4].map((item) => (
              <Box
                key={item}
                sx={{
                  width: 150,
                  height: 150,
                  bgcolor: 'grey.200',
                  borderRadius: 2,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Typography color="text.secondary">Preview {item}</Typography>
              </Box>
            ))}
          </Box>
        </Box>
      </Box>
    </Container>
  );
};

export default Welcome; 