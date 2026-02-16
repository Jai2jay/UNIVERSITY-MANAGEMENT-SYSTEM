import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import axiosInstance from '../../api/axiosConfig';
import {
  Container, Box, TextField, Button, Typography, Paper, Tab, Tabs,
  CircularProgress, InputAdornment, IconButton, MenuItem,
} from '@mui/material';
import {
  Visibility, VisibilityOff, School as SchoolIcon,
  Person, Badge, AdminPanelSettings,
} from '@mui/icons-material';
import { toast } from 'react-toastify';

const TAB_TYPES = ['student', 'faculty', 'admin'];
const TAB_LABELS = ['Student', 'Faculty', 'Admin'];
const TAB_ICONS = [<Person />, <Badge />, <AdminPanelSettings />];

const initialStudentData = {
  email: '', password: '', confirm_password: '',
  first_name: '', last_name: '', phone_number: '',
  department: '', enrollment_number: '', semester: 1,
};

const initialFacultyData = {
  email: '', password: '', confirm_password: '',
  first_name: '', last_name: '', phone_number: '',
  department: '', employee_id: '', designation: '',
};

const initialAdminData = {
  email: '', password: '', confirm_password: '',
  first_name: '', last_name: '', phone_number: '',
  employee_id: '',
};

const RegisterPage = () => {
  const navigate = useNavigate();
  const { register, isAuthenticated, userType } = useAuth();
  const [tabIndex, setTabIndex] = useState(0);
  const [formData, setFormData] = useState(initialStudentData);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [departments, setDepartments] = useState([]);

  useEffect(() => {
    if (isAuthenticated) navigate(`/${userType}/dashboard`);
  }, [isAuthenticated, userType, navigate]);

  useEffect(() => {
    const fetchDepartments = async () => {
      try {
        const response = await axiosInstance.get('/departments/');
        setDepartments(response.data.results || response.data || []);
      } catch {
        // departments may not be accessible before login
      }
    };
    fetchDepartments();
  }, []);

  const handleTabChange = (_, newValue) => {
    setTabIndex(newValue);
    setErrors({});
    switch (newValue) {
      case 0: setFormData(initialStudentData); break;
      case 1: setFormData(initialFacultyData); break;
      case 2: setFormData(initialAdminData); break;
      default: break;
    }
  };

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
    if (!formData.confirm_password) errs.confirm_password = 'Confirm your password';
    else if (formData.password !== formData.confirm_password)
      errs.confirm_password = 'Passwords do not match';
    if (!formData.first_name) errs.first_name = 'First name is required';
    if (!formData.last_name) errs.last_name = 'Last name is required';

    const type = TAB_TYPES[tabIndex];
    if (type === 'student') {
      if (!formData.department) errs.department = 'Department is required';
      if (!formData.enrollment_number) errs.enrollment_number = 'Enrollment number is required';
    }
    if (type === 'faculty') {
      if (!formData.department) errs.department = 'Department is required';
      if (!formData.employee_id) errs.employee_id = 'Employee ID is required';
    }
    if (type === 'admin') {
      if (!formData.employee_id) errs.employee_id = 'Employee ID is required';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const type = TAB_TYPES[tabIndex];
      const { confirm_password, ...submitData } = formData;
      const result = await register(submitData, type);
      if (result.success) {
        navigate('/login');
      }
    } catch (error) {
      const data = error?.response?.data;
      if (data && typeof data === 'object') {
        const fieldErrors = {};
        Object.entries(data).forEach(([key, value]) => {
          fieldErrors[key] = Array.isArray(value) ? value.join(' ') : value;
        });
        setErrors(fieldErrors);
      } else {
        toast.error('Registration failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const currentType = TAB_TYPES[tabIndex];

  return (
    <Container maxWidth="sm">
      <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', py: 4 }}>
        <Paper elevation={3} sx={{ p: 4, width: '100%' }}>
          <Box sx={{ textAlign: 'center', mb: 2 }}>
            <SchoolIcon sx={{ fontSize: 48, color: 'primary.main', mb: 1 }} />
            <Typography variant="h4" gutterBottom>Create Account</Typography>
            <Typography variant="body2" color="text.secondary">Register for the University Management System</Typography>
          </Box>

          <Tabs value={tabIndex} onChange={handleTabChange} variant="fullWidth" sx={{ mb: 3 }}>
            {TAB_LABELS.map((label, i) => (
              <Tab key={label} label={label} icon={TAB_ICONS[i]} iconPosition="start" />
            ))}
          </Tabs>

          <form onSubmit={handleSubmit}>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <TextField fullWidth label="First Name" name="first_name" value={formData.first_name}
                onChange={handleChange} error={!!errors.first_name} helperText={errors.first_name}
                margin="normal" />
              <TextField fullWidth label="Last Name" name="last_name" value={formData.last_name}
                onChange={handleChange} error={!!errors.last_name} helperText={errors.last_name}
                margin="normal" />
            </Box>

            <TextField fullWidth label="Email" name="email" type="email" value={formData.email}
              onChange={handleChange} error={!!errors.email} helperText={errors.email}
              margin="normal" autoComplete="email" />

            <TextField fullWidth label="Phone Number" name="phone_number" value={formData.phone_number}
              onChange={handleChange} error={!!errors.phone_number} helperText={errors.phone_number}
              margin="normal" />

            {(currentType === 'student' || currentType === 'faculty') && (
              <TextField fullWidth select label="Department" name="department"
                value={formData.department} onChange={handleChange}
                error={!!errors.department} helperText={errors.department}
                margin="normal">
                <MenuItem value="">Select Department</MenuItem>
                {departments.map((dept) => (
                  <MenuItem key={dept.id} value={dept.id}>{dept.name}</MenuItem>
                ))}
              </TextField>
            )}

            {currentType === 'student' && (
              <Box sx={{ display: 'flex', gap: 2 }}>
                <TextField fullWidth label="Enrollment Number" name="enrollment_number"
                  value={formData.enrollment_number} onChange={handleChange}
                  error={!!errors.enrollment_number} helperText={errors.enrollment_number}
                  margin="normal" />
                <TextField fullWidth label="Semester" name="semester" type="number"
                  value={formData.semester} onChange={handleChange}
                  error={!!errors.semester} helperText={errors.semester}
                  margin="normal" inputProps={{ min: 1, max: 8 }} />
              </Box>
            )}

            {currentType === 'faculty' && (
              <Box sx={{ display: 'flex', gap: 2 }}>
                <TextField fullWidth label="Employee ID" name="employee_id"
                  value={formData.employee_id} onChange={handleChange}
                  error={!!errors.employee_id} helperText={errors.employee_id}
                  margin="normal" />
                <TextField fullWidth label="Designation" name="designation"
                  value={formData.designation} onChange={handleChange}
                  error={!!errors.designation} helperText={errors.designation}
                  margin="normal" />
              </Box>
            )}

            {currentType === 'admin' && (
              <TextField fullWidth label="Employee ID" name="employee_id"
                value={formData.employee_id} onChange={handleChange}
                error={!!errors.employee_id} helperText={errors.employee_id}
                margin="normal" />
            )}

            <TextField fullWidth label="Password" name="password"
              type={showPassword ? 'text' : 'password'} value={formData.password}
              onChange={handleChange} error={!!errors.password} helperText={errors.password}
              margin="normal" autoComplete="new-password"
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

            <TextField fullWidth label="Confirm Password" name="confirm_password"
              type={showPassword ? 'text' : 'password'} value={formData.confirm_password}
              onChange={handleChange} error={!!errors.confirm_password}
              helperText={errors.confirm_password} margin="normal" autoComplete="new-password" />

            <Button type="submit" fullWidth variant="contained" size="large"
              disabled={loading} sx={{ mt: 3, mb: 2 }}>
              {loading ? <CircularProgress size={24} /> : 'Register'}
            </Button>

            <Typography variant="body2" align="center">
              Already have an account?{' '}
              <Link to="/login" style={{ color: '#1976d2' }}>Sign in</Link>
            </Typography>
          </form>
        </Paper>
      </Box>
    </Container>
  );
};

export default RegisterPage;
