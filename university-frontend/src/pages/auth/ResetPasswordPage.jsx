import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import authService from '../../api/authService';
import {
  Container, Box, TextField, Button, Typography, Paper,
  CircularProgress, Alert, InputAdornment, IconButton,
} from '@mui/material';
import {
  Visibility, VisibilityOff, School as SchoolIcon, LockReset as LockResetIcon,
} from '@mui/icons-material';
import { toast } from 'react-toastify';

const ResetPasswordPage = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ newPassword: '', confirmPassword: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
    setApiError('');
  };

  const validate = () => {
    const errs = {};
    if (!formData.newPassword) errs.newPassword = 'Password is required';
    else if (formData.newPassword.length < 8) errs.newPassword = 'Min 8 characters';
    if (!formData.confirmPassword) errs.confirmPassword = 'Confirm your password';
    else if (formData.newPassword !== formData.confirmPassword)
      errs.confirmPassword = 'Passwords do not match';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError('');
    if (!validate()) return;
    setLoading(true);
    try {
      await authService.resetPassword(token, formData.newPassword, formData.confirmPassword);
      toast.success('Password reset successfully! Please login with your new password.');
      navigate('/login');
    } catch (err) {
      const data = err?.response?.data;
      const message = data?.message || data?.detail || 'Reset failed. The link may have expired.';
      setApiError(message);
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
            <LockResetIcon sx={{ fontSize: 36, color: 'secondary.main', mb: 1 }} />
            <Typography variant="h5" gutterBottom>Reset Password</Typography>
            <Typography variant="body2" color="text.secondary">
              Enter your new password below.
            </Typography>
          </Box>

          <form onSubmit={handleSubmit}>
            {apiError && <Alert severity="error" sx={{ mb: 2 }}>{apiError}</Alert>}

            <TextField fullWidth label="New Password" name="newPassword"
              type={showPassword ? 'text' : 'password'} value={formData.newPassword}
              onChange={handleChange} error={!!errors.newPassword}
              helperText={errors.newPassword} margin="normal" autoComplete="new-password" autoFocus
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton onClick={() => setShowPassword(!showPassword)} edge="end">
                      {showPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />

            <TextField fullWidth label="Confirm Password" name="confirmPassword"
              type={showPassword ? 'text' : 'password'} value={formData.confirmPassword}
              onChange={handleChange} error={!!errors.confirmPassword}
              helperText={errors.confirmPassword} margin="normal" autoComplete="new-password" />

            <Button type="submit" fullWidth variant="contained" size="large"
              disabled={loading} sx={{ mt: 3, mb: 2 }}>
              {loading ? <CircularProgress size={24} /> : 'Reset Password'}
            </Button>

            <Typography variant="body2" align="center">
              <Link to="/login" style={{ color: '#1976d2' }}>Back to Login</Link>
            </Typography>
          </form>
        </Paper>
      </Box>
    </Container>
  );
};

export default ResetPasswordPage;
