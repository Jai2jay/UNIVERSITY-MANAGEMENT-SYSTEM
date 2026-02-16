import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  Container, Box, TextField, Button, Typography, Paper,
  CircularProgress, InputAdornment, IconButton,
} from '@mui/material';
import { Visibility, VisibilityOff, School as SchoolIcon } from '@mui/icons-material';

const LoginPage = () => {
  const navigate = useNavigate();
  const { login, isAuthenticated, userType } = useAuth();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  React.useEffect(() => {
    if (isAuthenticated) navigate(`/${userType}/dashboard`);
  }, [isAuthenticated, userType, navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const validate = () => {
    const errs = {};
    if (!formData.email) errs.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(formData.email)) errs.email = 'Invalid email';
    if (!formData.password) errs.password = 'Password is required';
    else if (formData.password.length < 8) errs.password = 'Min 8 characters';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const result = await login(formData.email, formData.password);
      if (result.success) navigate(`/${result.userType}/dashboard`);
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
            <Typography variant="h4" gutterBottom>University Management System</Typography>
            <Typography variant="body2" color="text.secondary">Sign in to continue</Typography>
          </Box>
          <form onSubmit={handleSubmit}>
            <TextField fullWidth label="Email" name="email" type="email" value={formData.email}
              onChange={handleChange} error={!!errors.email} helperText={errors.email}
              margin="normal" autoComplete="email" autoFocus />
            <TextField fullWidth label="Password" name="password"
              type={showPassword ? 'text' : 'password'} value={formData.password}
              onChange={handleChange} error={!!errors.password} helperText={errors.password}
              margin="normal" autoComplete="current-password"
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
            <Box sx={{ textAlign: 'right', mt: 1, mb: 2 }}>
              <Link to="/forgot-password" style={{ color: '#1976d2' }}>Forgot Password?</Link>
            </Box>
            <Button type="submit" fullWidth variant="contained" size="large" disabled={loading} sx={{ mt: 2, mb: 2 }}>
              {loading ? <CircularProgress size={24} /> : 'Login'}
            </Button>
            <Typography variant="body2" align="center">
              Don't have an account?{' '}
              <Link to="/register" style={{ color: '#1976d2' }}>Register here</Link>
            </Typography>
          </form>
        </Paper>
      </Box>
    </Container>
  );
};
export default LoginPage;
