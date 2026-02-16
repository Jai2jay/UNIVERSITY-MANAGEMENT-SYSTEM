import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Typography,
  Button,
  CircularProgress,
  Alert,
  TextField,
  Grid,
  MenuItem,
  FormControlLabel,
  Switch,
  Chip,
  IconButton,
  Tooltip,
} from '@mui/material';
import { Add, Edit, Delete, Refresh } from '@mui/icons-material';
import { toast } from 'react-toastify';
import { validateForm, required, email as emailValidator, minLength } from '../../utils/validators';
import Layout from '../../components/common/Layout';
import DataTable from '../../components/common/DataTable';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import facultyService from '../../api/facultyService';
import departmentService from '../../api/departmentService';

const INITIAL_FORM = {
  first_name: '',
  last_name: '',
  email: '',
  faculty_id: '',
  department: '',
  specialization: '',
  qualification: '',
  phone_number: '',
  date_of_joining: '',
  designation: '',
  password: '',
  is_active: true,
};

const DESIGNATION_OPTIONS = [
  'Professor',
  'Associate Professor',
  'Assistant Professor',
  'Lecturer',
  'Visiting Faculty',
];

const QUALIFICATION_OPTIONS = [
  'Ph.D.',
  'M.Tech',
  'M.Sc',
  'M.E.',
  'MBA',
  'M.Phil',
  'Other',
];

const ManageFacultyPage = () => {
  const [faculty, setFaculty] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [selectedFaculty, setSelectedFaculty] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState({});

  const fetchFaculty = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await facultyService.getAllFaculty();
      setFaculty(Array.isArray(response) ? response : response.results || []);
    } catch (err) {
      setError('Failed to load faculty.');
      toast.error('Failed to load faculty.');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchDepartments = useCallback(async () => {
    try {
      const response = await departmentService.getAllDepartments();
      const depts = Array.isArray(response) ? response : response.results || [];
      setDepartments(depts);
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    fetchFaculty();
    fetchDepartments();
  }, [fetchFaculty, fetchDepartments]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    setFormErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const handleAdd = () => {
    setFormData(INITIAL_FORM);
    setFormErrors({});
    setAddOpen(true);
  };

  const handleEdit = (fac) => {
    setSelectedFaculty(fac);
    setFormData({
      first_name: fac.first_name || fac.user?.first_name || '',
      last_name: fac.last_name || fac.user?.last_name || '',
      email: fac.email || fac.user?.email || '',
      faculty_id: fac.faculty_id || '',
      department: fac.department?.id || fac.department || '',
      specialization: fac.specialization || '',
      qualification: fac.qualification || '',
      phone_number: fac.phone_number || '',
      date_of_joining: fac.date_of_joining || '',
      designation: fac.designation || '',
      password: '',
      is_active: fac.is_active ?? true,
    });
    setFormErrors({});
    setEditOpen(true);
  };

  const handleDeleteClick = (fac) => {
    setSelectedFaculty(fac);
    setDeleteOpen(true);
  };

  const validateFacultyForm = (isEdit = false) => {
    const rules = {
      first_name: [required],
      last_name: [required],
      email: [emailValidator],
      faculty_id: [required],
      department: [required],
    };
    if (!isEdit || formData.password) {
      rules.password = [minLength(8)];
    }
    const errors = validateForm(formData, rules);
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleAddSubmit = async () => {
    if (!validateFacultyForm(false)) return;
    try {
      setSubmitting(true);
      await facultyService.createFaculty(formData);
      toast.success('Faculty added successfully!');
      setAddOpen(false);
      fetchFaculty();
    } catch (err) {
      toast.error('Failed to add faculty.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async () => {
    if (!selectedFaculty) return;
    if (!validateFacultyForm(true)) return;
    try {
      setSubmitting(true);
      const payload = { ...formData };
      if (!payload.password) delete payload.password;
      await facultyService.updateFaculty(selectedFaculty.id, payload);
      toast.success('Faculty updated successfully!');
      setEditOpen(false);
      fetchFaculty();
    } catch (err) {
      toast.error('Failed to update faculty.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!selectedFaculty) return;
    try {
      await facultyService.deleteFaculty(selectedFaculty.id);
      toast.success('Faculty deleted successfully!');
      setDeleteOpen(false);
      fetchFaculty();
    } catch (err) {
      toast.error('Failed to delete faculty.');
    }
  };

  const columns = [
    { field: 'faculty_id', headerName: 'Faculty ID' },
    {
      field: 'name',
      headerName: 'Name',
      renderCell: (row) =>
        row.first_name || row.user?.first_name
          ? `${row.first_name || row.user?.first_name || ''} ${row.last_name || row.user?.last_name || ''}`.trim()
          : row.name || '—',
    },
    {
      field: 'email',
      headerName: 'Email',
      renderCell: (row) => row.email || row.user?.email || '—',
    },
    {
      field: 'department',
      headerName: 'Department',
      renderCell: (row) =>
        typeof row.department === 'object'
          ? row.department?.department_name || row.department?.name || '—'
          : row.department_name || row.department || '—',
    },
    { field: 'specialization', headerName: 'Specialization' },
    { field: 'qualification', headerName: 'Qualification' },
    {
      field: 'is_active',
      headerName: 'Status',
      renderCell: (row) => (
        <Chip
          label={row.is_active ? 'Active' : 'Inactive'}
          color={row.is_active ? 'success' : 'default'}
          size="small"
        />
      ),
    },
    {
      field: 'actions',
      headerName: 'Actions',
      sortable: false,
      renderCell: (row) => (
        <Box>
          <Tooltip title="Edit">
            <IconButton size="small" onClick={() => handleEdit(row)}>
              <Edit fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Delete">
            <IconButton size="small" color="error" onClick={() => handleDeleteClick(row)}>
              <Delete fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      ),
    },
  ];

  const renderForm = (isEdit = false) => (
    <Grid container spacing={2}>
      <Grid item xs={12} sm={6}>
        <TextField
          fullWidth
          label="First Name"
          name="first_name"
          value={formData.first_name}
          onChange={handleChange}
          required
          size="small"
          error={!!formErrors.first_name}
          helperText={formErrors.first_name}
        />
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          fullWidth
          label="Last Name"
          name="last_name"
          value={formData.last_name}
          onChange={handleChange}
          required
          size="small"
          error={!!formErrors.last_name}
          helperText={formErrors.last_name}
        />
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          fullWidth
          label="Email"
          name="email"
          type="email"
          value={formData.email}
          onChange={handleChange}
          required
          size="small"
          error={!!formErrors.email}
          helperText={formErrors.email}
        />
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          fullWidth
          label="Faculty ID"
          name="faculty_id"
          value={formData.faculty_id}
          onChange={handleChange}
          required
          size="small"
          disabled={isEdit}
          error={!!formErrors.faculty_id}
          helperText={formErrors.faculty_id}
        />
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          fullWidth
          select
          label="Department"
          name="department"
          value={formData.department}
          onChange={handleChange}
          required
          size="small"
          error={!!formErrors.department}
          helperText={formErrors.department}
        >
          {departments.map((dept) => (
            <MenuItem key={dept.id} value={dept.id}>
              {dept.department_name || dept.name}
            </MenuItem>
          ))}
        </TextField>
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          fullWidth
          select
          label="Designation"
          name="designation"
          value={formData.designation}
          onChange={handleChange}
          size="small"
        >
          {DESIGNATION_OPTIONS.map((d) => (
            <MenuItem key={d} value={d}>
              {d}
            </MenuItem>
          ))}
        </TextField>
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          fullWidth
          label="Specialization"
          name="specialization"
          value={formData.specialization}
          onChange={handleChange}
          size="small"
        />
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          fullWidth
          select
          label="Qualification"
          name="qualification"
          value={formData.qualification}
          onChange={handleChange}
          size="small"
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
          fullWidth
          label="Phone Number"
          name="phone_number"
          value={formData.phone_number}
          onChange={handleChange}
          size="small"
        />
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          fullWidth
          label="Date of Joining"
          name="date_of_joining"
          type="date"
          value={formData.date_of_joining}
          onChange={handleChange}
          InputLabelProps={{ shrink: true }}
          size="small"
        />
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          fullWidth
          label={isEdit ? 'New Password (leave blank to keep)' : 'Password'}
          name="password"
          type="password"
          value={formData.password}
          onChange={handleChange}
          required={!isEdit}
          size="small"
          error={!!formErrors.password}
          helperText={formErrors.password}
        />
      </Grid>
      <Grid item xs={12} sm={6}>
        <FormControlLabel
          control={
            <Switch
              checked={formData.is_active}
              onChange={(e) => setFormData((prev) => ({ ...prev, is_active: e.target.checked }))}
              name="is_active"
            />
          }
          label="Active"
          sx={{ mt: 1 }}
        />
      </Grid>
    </Grid>
  );

  if (loading) {
    return (
      <Layout>
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
          <CircularProgress />
        </Box>
      </Layout>
    );
  }

  return (
    <Layout>
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
        <Typography variant="h4" fontWeight={700}>
          Manage Faculty
        </Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button variant="outlined" startIcon={<Refresh />} onClick={fetchFaculty}>
            Refresh
          </Button>
          <Button variant="contained" startIcon={<Add />} onClick={handleAdd}>
            Add Faculty
          </Button>
        </Box>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <DataTable
        columns={columns}
        data={faculty}
        title={`Faculty (${faculty.length})`}
        searchable
        searchFields={['faculty_id', 'first_name', 'last_name', 'email', 'name', 'specialization']}
      />

      {/* Add Faculty Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Faculty"
        maxWidth="md"
        actions={
          <>
            <Button onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button variant="contained" onClick={handleAddSubmit} disabled={submitting}>
              {submitting ? <CircularProgress size={20} /> : 'Add Faculty'}
            </Button>
          </>
        }
      >
        {renderForm(false)}
      </Modal>

      {/* Edit Faculty Modal */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit Faculty"
        maxWidth="md"
        actions={
          <>
            <Button onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button variant="contained" onClick={handleEditSubmit} disabled={submitting}>
              {submitting ? <CircularProgress size={20} /> : 'Update Faculty'}
            </Button>
          </>
        }
      >
        {renderForm(true)}
      </Modal>

      {/* Delete Confirm Dialog */}
      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDeleteConfirm}
        title="Delete Faculty"
        message={`Are you sure you want to delete faculty "${selectedFaculty?.faculty_id || ''}"? This action cannot be undone.`}
        confirmText="Delete"
        confirmColor="error"
      />
    </Layout>
  );
};

export default ManageFacultyPage;
