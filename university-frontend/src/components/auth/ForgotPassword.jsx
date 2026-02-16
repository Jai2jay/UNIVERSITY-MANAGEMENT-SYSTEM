import React, { useState } from 'react';
import {
  Box,
  TextField,
  Button,
  Typography,
  InputAdornment,
  Alert,
  CircularProgress,
  Link,
} from '@mui/material';
import { Email, ArrowBack } from '@mui/icons-material';

const ForgotPassword = ({ onSubmit, onBackToLogin, loading = false, error = null, success = null }) => {
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');

  const validate = () => {
    if (!email.trim()) {
      setEmailError('Email is required');
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailError('Enter a valid email address');
      return false;
    }
    setEmailError('');
    return true;
  };

  const handleChange = (e) => {
    setEmail(e.target.value);
    if (emailError) setEmailError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validate() && onSubmit) {
      onSubmit(email);
    }
  };

  return (
    <Box
      component="form"
      onSubmit={handleSubmit}
      noValidate
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 2.5,
        width: '100%',
        maxWidth: 420,
        mx: 'auto',
      }}
    >
      <Typography variant="h4" component="h1" textAlign="center" fontWeight={700}>
        Forgot Password
      </Typography>
      <Typography variant="body2" textAlign="center" color="text.secondary" sx={{ mb: 1 }}>
        Enter your email address and we&apos;ll send you a link to reset your password.
      </Typography>

      {error && (
        <Alert severity="error">{error}</Alert>
      )}

      {success && (
        <Alert severity="success">{success}</Alert>
      )}

      <TextField
        label="Email Address"
        name="email"
        type="email"
        value={email}
        onChange={handleChange}
        error={!!emailError}
        helperText={emailError}
        fullWidth
        required
        autoComplete="email"
        autoFocus
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <Email color={emailError ? 'error' : 'action'} />
            </InputAdornment>
          ),
        }}
      />

      <Button
        type="submit"
        variant="contained"
        size="large"
        fullWidth
        disabled={loading}
        sx={{ py: 1.4, fontWeight: 600, textTransform: 'none', fontSize: '1rem' }}
      >
        {loading ? <CircularProgress size={24} color="inherit" /> : 'Send Reset Link'}
      </Button>

      <Box sx={{ textAlign: 'center' }}>
        <Link
          component="button"
          type="button"
          variant="body2"
          onClick={onBackToLogin}
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 0.5,
            textDecoration: 'none',
            cursor: 'pointer',
            '&:hover': { textDecoration: 'underline' },
          }}
        >
          <ArrowBack fontSize="small" />
          Back to Sign In
        </Link>
      </Box>
    </Box>
  );
};

export default ForgotPassword;
