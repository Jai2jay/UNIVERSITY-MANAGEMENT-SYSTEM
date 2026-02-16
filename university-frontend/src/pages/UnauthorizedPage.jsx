import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Container, Box, Typography, Button } from '@mui/material';
import { Lock } from '@mui/icons-material';

const UnauthorizedPage = () => {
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
        <Lock sx={{ fontSize: 80, color: 'warning.main' }} />
        <Typography variant="h2" fontWeight="bold" color="text.secondary">
          403
        </Typography>
        <Typography variant="h5">Access Denied</Typography>
        <Typography color="text.secondary">
          You don't have permission to access this page.
        </Typography>
        <Button variant="contained" onClick={() => navigate(-1)} sx={{ mt: 2 }}>
          Go Back
        </Button>
      </Box>
    </Container>
  );
};

export default UnauthorizedPage;
