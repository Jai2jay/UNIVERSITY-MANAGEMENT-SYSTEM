import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Container, Box, Typography, Button } from '@mui/material';
import { ErrorOutline } from '@mui/icons-material';

const NotFoundPage = () => {
  const navigate = useNavigate();

  return (
    <Container maxWidth="sm">
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          gap: 2,
        }}
      >
        <ErrorOutline sx={{ fontSize: 80, color: 'text.secondary' }} />
        <Typography variant="h2" fontWeight="bold" color="text.secondary">
          404
        </Typography>
        <Typography variant="h5">Page Not Found</Typography>
        <Typography color="text.secondary">
          The page you're looking for doesn't exist or has been moved.
        </Typography>
        <Button variant="contained" onClick={() => navigate(-1)} sx={{ mt: 2 }}>
          Go Back
        </Button>
      </Box>
    </Container>
  );
};

export default NotFoundPage;
