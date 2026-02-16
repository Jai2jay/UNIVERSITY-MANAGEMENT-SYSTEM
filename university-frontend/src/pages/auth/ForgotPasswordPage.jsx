import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import authService from '../../api/authService';
import {
  Container, Box, TextField, Button, Typography, Paper,
  CircularProgress, Alert,
} from '@mui/material';
import { School as SchoolIcon, Email as EmailIcon } from '@mui/icons-material';

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const validate = () => {
    if (!email) { setError('Email is required'); return false; }
    if (!/\S+@\S+\.\S+/.test(email)) { setError('Invalid email address'); return false; }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!validate()) return;
    setLoading(true);
    try {
      await authService.forgotPassword(email);
      setSuccess(true);
    } catch (err) {
      const message = err?.response?.data?.message
        || err?.response?.data?.detail
        || 'Something went wrong. Please try again.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="sm">
      <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Paper elevation={3} sx={{ p: 4, width: '100%' }}>
          <Box sx={{ textAlign: 'center', mb: 3 }}>
            <SchoolIcon sx={{ fontSize: 48, color: 'primary.main', mb: 1 }} />
            <Typography variant="h5" gutterBottom>Forgot Password</Typography>
            <Typography variant="body2" color="text.secondary">
              Enter your registered email and we'll send you a reset link.
            </Typography>
          </Box>

          {success ? (
            <Box sx={{ textAlign: 'center' }}>
              <EmailIcon sx={{ fontSize: 64, color: 'success.main', mb: 2 }} />
              <Alert severity="success" sx={{ mb: 3 }}>
                Password reset link has been sent to <strong>{email}</strong>. Please check your inbox.
              </Alert>
              <Typography variant="body2">
                Didn't receive the email? Check your spam folder or{' '}
                <Button size="small" onClick={() => setSuccess(false)}>try again</Button>
              </Typography>
              <Box sx={{ mt: 3 }}>
                <Link to="/login" style={{ color: '#1976d2' }}>Back to Login</Link>
              </Box>
            </Box>
          ) : (
            <form onSubmit={handleSubmit}>
              {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

              <TextField fullWidth label="Email Address" type="email" value={email}
                onChange={(e) => { setEmail(e.target.value); setError(''); }}
                margin="normal" autoComplete="email" autoFocus />

              <Button type="submit" fullWidth variant="contained" size="large"
                disabled={loading} sx={{ mt: 3, mb: 2 }}>
                {loading ? <CircularProgress size={24} /> : 'Send Reset Link'}
              </Button>

              <Typography variant="body2" align="center">
                Remember your password?{' '}
                <Link to="/login" style={{ color: '#1976d2' }}>Sign in</Link>
              </Typography>
            </form>
          )}
        </Paper>
      </Box>
    </Container>
  );
};

export default ForgotPasswordPage;
