import React, { useState } from 'react';
import {
  Box,
  TextField,
  Button,
  Typography,
  InputAdornment,
  IconButton,
  Alert,
  CircularProgress,
} from '@mui/material';
import { Visibility, VisibilityOff, Lock, VpnKey } from '@mui/icons-material';

const ResetPassword = ({ onSubmit, loading = false, error = null, token: tokenProp = '' }) => {
  const [formData, setFormData] = useState({
    token: tokenProp,
    new_password: '',
    confirm_password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const newErrors = {};

    if (!formData.token.trim()) {
      newErrors.token = 'Reset token is required';
    }

    if (!formData.new_password) {
      newErrors.new_password = 'New password is required';
    } else if (formData.new_password.length < 8) {
      newErrors.new_password = 'Password must be at least 8 characters';
    } else if (!/(?=.*[a-z])/.test(formData.new_password)) {
      newErrors.new_password = 'Must contain at least one lowercase letter';
    } else if (!/(?=.*[A-Z])/.test(formData.new_password)) {
      newErrors.new_password = 'Must contain at least one uppercase letter';
    } else if (!/(?=.*\d)/.test(formData.new_password)) {
      newErrors.new_password = 'Must contain at least one number';
    }

    if (!formData.confirm_password) {
      newErrors.confirm_password = 'Please confirm your password';
    } else if (formData.new_password !== formData.confirm_password) {
      newErrors.confirm_password = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validate() && onSubmit) {
      onSubmit({
        token: formData.token,
        new_password: formData.new_password,
        confirm_password: formData.confirm_password,
      });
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
        Reset Password
      </Typography>
      <Typography variant="body2" textAlign="center" color="text.secondary" sx={{ mb: 1 }}>
        Enter your reset token and choose a new password
      </Typography>

      {error && (
        <Alert severity="error">{error}</Alert>
      )}

      {!tokenProp && (
        <TextField
          label="Reset Token"
          name="token"
          value={formData.token}
          onChange={handleChange}
          error={!!errors.token}
          helperText={errors.token}
          fullWidth
          required
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <VpnKey color={errors.token ? 'error' : 'action'} />
              </InputAdornment>
            ),
          }}
        />
      )}

      <TextField
        label="New Password"
        name="new_password"
        type={showPassword ? 'text' : 'password'}
        value={formData.new_password}
        onChange={handleChange}
        error={!!errors.new_password}
        helperText={errors.new_password}
        fullWidth
        required
        autoComplete="new-password"
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <Lock color={errors.new_password ? 'error' : 'action'} />
            </InputAdornment>
          ),
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((p) => !p)}
                edge="end"
                size="small"
              >
                {showPassword ? <VisibilityOff /> : <Visibility />}
              </IconButton>
            </InputAdornment>
          ),
        }}
      />

      <TextField
        label="Confirm New Password"
        name="confirm_password"
        type={showConfirmPassword ? 'text' : 'password'}
        value={formData.confirm_password}
        onChange={handleChange}
        error={!!errors.confirm_password}
        helperText={errors.confirm_password}
        fullWidth
        required
        autoComplete="new-password"
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <Lock color={errors.confirm_password ? 'error' : 'action'} />
            </InputAdornment>
          ),
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowConfirmPassword((p) => !p)}
                edge="end"
                size="small"
              >
                {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
              </IconButton>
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
        sx={{ mt: 1, py: 1.4, fontWeight: 600, textTransform: 'none', fontSize: '1rem' }}
      >
        {loading ? <CircularProgress size={24} color="inherit" /> : 'Reset Password'}
      </Button>
    </Box>
  );
};

export default ResetPassword;
