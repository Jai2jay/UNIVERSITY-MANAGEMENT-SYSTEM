import React, { useState } from 'react';
import {
  Box,
  TextField,
  Button,
  Typography,
  MenuItem,
  Tab,
  Tabs,
  Grid,
  InputAdornment,
  IconButton,
  Alert,
  CircularProgress,
  Divider,
} from '@mui/material';
import { Visibility, VisibilityOff } from '@mui/icons-material';

const GENDER_OPTIONS = ['Male', 'Female', 'Other'];
const YEAR_OPTIONS = [1, 2, 3, 4];
const SECTION_OPTIONS = ['A', 'B', 'C', 'D'];
const QUALIFICATION_OPTIONS = ['PhD', 'M.Tech', 'M.Sc', 'MBA', 'M.Phil', 'Other'];
const ADMIN_ROLE_OPTIONS = ['Super Admin', 'Department Admin', 'Exam Controller'];

const initialStudentData = {
  email: '',
  password: '',
  confirm_password: '',
  first_name: '',
  last_name: '',
  student_id: '',
  phone_number: '',
  date_of_birth: '',
  gender: '',
  department_id: '',
  year: '',
  section: '',
  enrollment_date: '',
};

const initialFacultyData = {
  email: '',
  password: '',
  confirm_password: '',
  first_name: '',
  last_name: '',
  phone_number: '',
  faculty_id: '',
  department_id: '',
  specialization: '',
  qualification: '',
  experience_years: '',
  joining_date: '',
};

const initialAdminData = {
  email: '',
  password: '',
  confirm_password: '',
  first_name: '',
  last_name: '',
  phone_number: '',
  admin_id: '',
  role: '',
  department_id: '',
};

const RegisterForm = ({ onSubmit, loading = false, error = null, departments = [] }) => {
  const [userType, setUserType] = useState(0); // 0=student, 1=faculty, 2=admin
  const [formData, setFormData] = useState(initialStudentData);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});

  const userTypeLabel = ['student', 'faculty', 'admin'][userType];

  const handleTabChange = (_e, newValue) => {
    setUserType(newValue);
    setErrors({});
    if (newValue === 0) setFormData(initialStudentData);
    else if (newValue === 1) setFormData(initialFacultyData);
    else setFormData(initialAdminData);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const newErrors = {};

    // Common validations
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Enter a valid email address';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    }

    if (!formData.confirm_password) {
      newErrors.confirm_password = 'Please confirm your password';
    } else if (formData.password !== formData.confirm_password) {
      newErrors.confirm_password = 'Passwords do not match';
    }

    if (!formData.first_name.trim()) newErrors.first_name = 'First name is required';
    if (!formData.last_name.trim()) newErrors.last_name = 'Last name is required';

    if (formData.phone_number && !/^\+?[\d\s-]{7,15}$/.test(formData.phone_number)) {
      newErrors.phone_number = 'Enter a valid phone number';
    }

    // Student-specific
    if (userType === 0) {
      if (!formData.student_id.trim()) newErrors.student_id = 'Student ID is required';
      if (!formData.department_id) newErrors.department_id = 'Department is required';
      if (!formData.year) newErrors.year = 'Year is required';
      if (!formData.section) newErrors.section = 'Section is required';
      if (!formData.date_of_birth) newErrors.date_of_birth = 'Date of birth is required';
      if (!formData.gender) newErrors.gender = 'Gender is required';
      if (!formData.enrollment_date) newErrors.enrollment_date = 'Enrollment date is required';
    }

    // Faculty-specific
    if (userType === 1) {
      if (!formData.faculty_id.trim()) newErrors.faculty_id = 'Faculty ID is required';
      if (!formData.department_id) newErrors.department_id = 'Department is required';
      if (!formData.qualification) newErrors.qualification = 'Qualification is required';
      if (!formData.specialization.trim()) newErrors.specialization = 'Specialization is required';
      if (formData.experience_years !== '' && (isNaN(formData.experience_years) || Number(formData.experience_years) < 0)) {
        newErrors.experience_years = 'Enter a valid number';
      }
      if (!formData.joining_date) newErrors.joining_date = 'Joining date is required';
    }

    // Admin-specific
    if (userType === 2) {
      if (!formData.admin_id.trim()) newErrors.admin_id = 'Admin ID is required';
      if (!formData.role) newErrors.role = 'Role is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validate() && onSubmit) {
      const { confirm_password, ...submitData } = formData;
      onSubmit({ ...submitData, user_type: userTypeLabel });
    }
  };

  const renderCommonFields = () => (
    <>
      <Grid item xs={12} sm={6}>
        <TextField
          label="First Name"
          name="first_name"
          value={formData.first_name}
          onChange={handleChange}
          error={!!errors.first_name}
          helperText={errors.first_name}
          fullWidth
          required
        />
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          label="Last Name"
          name="last_name"
          value={formData.last_name}
          onChange={handleChange}
          error={!!errors.last_name}
          helperText={errors.last_name}
          fullWidth
          required
        />
      </Grid>
      <Grid item xs={12}>
        <TextField
          label="Email Address"
          name="email"
          type="email"
          value={formData.email}
          onChange={handleChange}
          error={!!errors.email}
          helperText={errors.email}
          fullWidth
          required
          autoComplete="email"
        />
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          label="Password"
          name="password"
          type={showPassword ? 'text' : 'password'}
          value={formData.password}
          onChange={handleChange}
          error={!!errors.password}
          helperText={errors.password}
          fullWidth
          required
          InputProps={{
            endAdornment: (
              <InputAdornment position="end">
                <IconButton onClick={() => setShowPassword((p) => !p)} edge="end" size="small">
                  {showPassword ? <VisibilityOff /> : <Visibility />}
                </IconButton>
              </InputAdornment>
            ),
          }}
        />
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          label="Confirm Password"
          name="confirm_password"
          type={showConfirmPassword ? 'text' : 'password'}
          value={formData.confirm_password}
          onChange={handleChange}
          error={!!errors.confirm_password}
          helperText={errors.confirm_password}
          fullWidth
          required
          InputProps={{
            endAdornment: (
              <InputAdornment position="end">
                <IconButton onClick={() => setShowConfirmPassword((p) => !p)} edge="end" size="small">
                  {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
                </IconButton>
              </InputAdornment>
            ),
          }}
        />
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          label="Phone Number"
          name="phone_number"
          value={formData.phone_number}
          onChange={handleChange}
          error={!!errors.phone_number}
          helperText={errors.phone_number}
          fullWidth
          placeholder="+1234567890"
        />
      </Grid>
    </>
  );

  const renderStudentFields = () => (
    <>
      <Grid item xs={12} sm={6}>
        <TextField
          label="Student ID"
          name="student_id"
          value={formData.student_id}
          onChange={handleChange}
          error={!!errors.student_id}
          helperText={errors.student_id}
          fullWidth
          required
        />
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          label="Date of Birth"
          name="date_of_birth"
          type="date"
          value={formData.date_of_birth}
          onChange={handleChange}
          error={!!errors.date_of_birth}
          helperText={errors.date_of_birth}
          fullWidth
          required
          InputLabelProps={{ shrink: true }}
        />
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          label="Gender"
          name="gender"
          select
          value={formData.gender}
          onChange={handleChange}
          error={!!errors.gender}
          helperText={errors.gender}
          fullWidth
          required
        >
          {GENDER_OPTIONS.map((g) => (
            <MenuItem key={g} value={g}>
              {g}
            </MenuItem>
          ))}
        </TextField>
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          label="Department"
          name="department_id"
          select
          value={formData.department_id}
          onChange={handleChange}
          error={!!errors.department_id}
          helperText={errors.department_id}
          fullWidth
          required
        >
          {departments.map((dept) => (
            <MenuItem key={dept.id} value={dept.id}>
              {dept.name}
            </MenuItem>
          ))}
        </TextField>
      </Grid>
      <Grid item xs={12} sm={4}>
        <TextField
          label="Year"
          name="year"
          select
          value={formData.year}
          onChange={handleChange}
          error={!!errors.year}
          helperText={errors.year}
          fullWidth
          required
        >
          {YEAR_OPTIONS.map((y) => (
            <MenuItem key={y} value={y}>
              {y}
            </MenuItem>
          ))}
        </TextField>
      </Grid>
      <Grid item xs={12} sm={4}>
        <TextField
          label="Section"
          name="section"
          select
          value={formData.section}
          onChange={handleChange}
          error={!!errors.section}
          helperText={errors.section}
          fullWidth
          required
        >
          {SECTION_OPTIONS.map((s) => (
            <MenuItem key={s} value={s}>
              {s}
            </MenuItem>
          ))}
        </TextField>
      </Grid>
      <Grid item xs={12} sm={4}>
        <TextField
          label="Enrollment Date"
          name="enrollment_date"
          type="date"
          value={formData.enrollment_date}
          onChange={handleChange}
          error={!!errors.enrollment_date}
          helperText={errors.enrollment_date}
          fullWidth
          required
          InputLabelProps={{ shrink: true }}
        />
      </Grid>
    </>
  );

  const renderFacultyFields = () => (
    <>
      <Grid item xs={12} sm={6}>
        <TextField
          label="Faculty ID"
          name="faculty_id"
          value={formData.faculty_id}
          onChange={handleChange}
          error={!!errors.faculty_id}
          helperText={errors.faculty_id}
          fullWidth
          required
        />
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          label="Department"
          name="department_id"
          select
          value={formData.department_id}
          onChange={handleChange}
          error={!!errors.department_id}
          helperText={errors.department_id}
          fullWidth
          required
        >
          {departments.map((dept) => (
            <MenuItem key={dept.id} value={dept.id}>
              {dept.name}
            </MenuItem>
          ))}
        </TextField>
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          label="Specialization"
          name="specialization"
          value={formData.specialization}
          onChange={handleChange}
          error={!!errors.specialization}
          helperText={errors.specialization}
          fullWidth
          required
        />
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          label="Qualification"
          name="qualification"
          select
          value={formData.qualification}
          onChange={handleChange}
          error={!!errors.qualification}
          helperText={errors.qualification}
          fullWidth
          required
        >
          {QUALIFICATION_OPTIONS.map((q) => (
            <MenuItem key={q} value={q}>
              {q}
            </MenuItem>
          ))}
        </TextField>
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          label="Experience (Years)"
          name="experience_years"
          type="number"
          value={formData.experience_years}
          onChange={handleChange}
          error={!!errors.experience_years}
          helperText={errors.experience_years}
          fullWidth
          inputProps={{ min: 0 }}
        />
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          label="Joining Date"
          name="joining_date"
          type="date"
          value={formData.joining_date}
          onChange={handleChange}
          error={!!errors.joining_date}
          helperText={errors.joining_date}
          fullWidth
          required
          InputLabelProps={{ shrink: true }}
        />
      </Grid>
    </>
  );

  const renderAdminFields = () => (
    <>
      <Grid item xs={12} sm={6}>
        <TextField
          label="Admin ID"
          name="admin_id"
          value={formData.admin_id}
          onChange={handleChange}
          error={!!errors.admin_id}
          helperText={errors.admin_id}
          fullWidth
          required
        />
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          label="Role"
          name="role"
          select
          value={formData.role}
          onChange={handleChange}
          error={!!errors.role}
          helperText={errors.role}
          fullWidth
          required
        >
          {ADMIN_ROLE_OPTIONS.map((r) => (
            <MenuItem key={r} value={r}>
              {r}
            </MenuItem>
          ))}
        </TextField>
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          label="Department (Optional)"
          name="department_id"
          select
          value={formData.department_id}
          onChange={handleChange}
          fullWidth
        >
          <MenuItem value="">
            <em>None</em>
          </MenuItem>
          {departments.map((dept) => (
            <MenuItem key={dept.id} value={dept.id}>
              {dept.name}
            </MenuItem>
          ))}
        </TextField>
      </Grid>
    </>
  );

  return (
    <Box
      component="form"
      onSubmit={handleSubmit}
      noValidate
      sx={{ width: '100%', maxWidth: 640, mx: 'auto' }}
    >
      <Typography variant="h4" component="h1" textAlign="center" fontWeight={700} gutterBottom>
        Create Account
      </Typography>
      <Typography variant="body2" textAlign="center" color="text.secondary" sx={{ mb: 2 }}>
        Register as a student, faculty member, or admin
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Tabs value={userType} onChange={handleTabChange} variant="fullWidth" centered>
          <Tab label="Student" />
          <Tab label="Faculty" />
          <Tab label="Admin" />
        </Tabs>
      </Box>

      <Grid container spacing={2}>
        {renderCommonFields()}

        <Grid item xs={12}>
          <Divider sx={{ my: 1 }} />
        </Grid>

        {userType === 0 && renderStudentFields()}
        {userType === 1 && renderFacultyFields()}
        {userType === 2 && renderAdminFields()}
      </Grid>

      <Button
        type="submit"
        variant="contained"
        size="large"
        fullWidth
        disabled={loading}
        sx={{ mt: 3, py: 1.4, fontWeight: 600, textTransform: 'none', fontSize: '1rem' }}
      >
        {loading ? <CircularProgress size={24} color="inherit" /> : 'Register'}
      </Button>
    </Box>
  );
};

export default RegisterForm;
