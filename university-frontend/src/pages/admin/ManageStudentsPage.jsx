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
import Layout from '../../components/common/Layout';
import DataTable from '../../components/common/DataTable';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { useAuth } from '../../context/AuthContext';
import studentService from '../../api/studentService';
import departmentService from '../../api/departmentService';
import { validateForm, required, email as emailValidator, minLength } from '../../utils/validators';

const INITIAL_FORM = {
  first_name: '',
  last_name: '',
  email: '',
  student_id: '',
  department: '',
  year: '',
  section: '',
  date_of_birth: '',
  phone_number: '',
  address: '',
  password: '',
  is_active: true,
};

const YEAR_OPTIONS = [
  { value: 1, label: '1st Year' },
  { value: 2, label: '2nd Year' },
  { value: 3, label: '3rd Year' },
  { value: 4, label: '4th Year' },
];

const SECTION_OPTIONS = ['A', 'B', 'C', 'D', 'E'];

const ManageStudentsPage = () => {
  useAuth();
  const [students, setStudents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState({});

  const fetchStudents = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await studentService.getAllStudents();
      setStudents(Array.isArray(response) ? response : response.results || []);
    } catch (err) {
      setError('Failed to load students.');
      toast.error('Failed to load students.');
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
    fetchStudents();
    fetchDepartments();
  }, [fetchStudents, fetchDepartments]);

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

  const handleEdit = (student) => {
    setSelectedStudent(student);
    setFormData({
      first_name: student.first_name || student.user?.first_name || '',
      last_name: student.last_name || student.user?.last_name || '',
      email: student.email || student.user?.email || '',
      student_id: student.student_id || '',
      department: student.department?.id || student.department || '',
      year: student.year || '',
      section: student.section || '',
      date_of_birth: student.date_of_birth || '',
      phone_number: student.phone_number || '',
      address: student.address || '',
      password: '',
      is_active: student.is_active ?? true,
    });
    setFormErrors({});
    setEditOpen(true);
  };

  const handleDeleteClick = (student) => {
    setSelectedStudent(student);
    setDeleteOpen(true);
  };

  const validateStudentForm = (isEdit = false) => {
    const rules = {
      first_name: [required],
      last_name: [required],
      email: [emailValidator],
      student_id: [required],
      department: [required],
      year: [required],
      section: [required],
    };
    if (!isEdit || formData.password) {
      rules.password = [minLength(8)];
    }
    const errors = validateForm(formData, rules);
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleAddSubmit = async () => {
    if (!validateStudentForm(false)) return;
    try {
      setSubmitting(true);
      await studentService.createStudent(formData);
      toast.success('Student added successfully!');
      setAddOpen(false);
      fetchStudents();
    } catch (err) {
      toast.error('Failed to add student.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async () => {
    if (!selectedStudent) return;
    if (!validateStudentForm(true)) return;
    try {
      setSubmitting(true);
      const payload = { ...formData };
      if (!payload.password) delete payload.password;
      await studentService.updateStudent(selectedStudent.id, payload);
      toast.success('Student updated successfully!');
      setEditOpen(false);
      fetchStudents();
    } catch (err) {
      toast.error('Failed to update student.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!selectedStudent) return;
    try {
      await studentService.deleteStudent(selectedStudent.id);
      toast.success('Student deleted successfully!');
      setDeleteOpen(false);
      fetchStudents();
    } catch (err) {
      toast.error('Failed to delete student.');
    }
  };

  const columns = [
    { field: 'student_id', headerName: 'Student ID' },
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
    { field: 'year', headerName: 'Year' },
    { field: 'section', headerName: 'Section' },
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
          label="Student ID"
          name="student_id"
          value={formData.student_id}
          onChange={handleChange}
          required
          size="small"
          disabled={isEdit}
          error={!!formErrors.student_id}
          helperText={formErrors.student_id}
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
      <Grid item xs={12} sm={3}>
        <TextField
          fullWidth
          select
          label="Year"
          name="year"
          value={formData.year}
          onChange={handleChange}
          required
          size="small"
          error={!!formErrors.year}
          helperText={formErrors.year}
        >
          {YEAR_OPTIONS.map((opt) => (
            <MenuItem key={opt.value} value={opt.value}>
              {opt.label}
            </MenuItem>
          ))}
        </TextField>
      </Grid>
      <Grid item xs={12} sm={3}>
        <TextField
          fullWidth
          select
          label="Section"
          name="section"
          value={formData.section}
          onChange={handleChange}
          required
          size="small"
          error={!!formErrors.section}
          helperText={formErrors.section}
        >
          {SECTION_OPTIONS.map((s) => (
            <MenuItem key={s} value={s}>
              {s}
            </MenuItem>
          ))}
        </TextField>
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          fullWidth
          label="Date of Birth"
          name="date_of_birth"
          type="date"
          value={formData.date_of_birth}
          onChange={handleChange}
          InputLabelProps={{ shrink: true }}
          size="small"
        />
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
      <Grid item xs={12}>
        <TextField
          fullWidth
          label="Address"
          name="address"
          value={formData.address}
          onChange={handleChange}
          multiline
          rows={2}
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
          Manage Students
        </Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button variant="outlined" startIcon={<Refresh />} onClick={fetchStudents}>
            Refresh
          </Button>
          <Button variant="contained" startIcon={<Add />} onClick={handleAdd}>
            Add Student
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
        data={students}
        title={`Students (${students.length})`}
        searchable
        searchFields={['student_id', 'first_name', 'last_name', 'email', 'name', 'section']}
      />

      {/* Add Student Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Student"
        maxWidth="md"
        actions={
          <>
            <Button onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button variant="contained" onClick={handleAddSubmit} disabled={submitting}>
              {submitting ? <CircularProgress size={20} /> : 'Add Student'}
            </Button>
          </>
        }
      >
        {renderForm(false)}
      </Modal>

      {/* Edit Student Modal */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit Student"
        maxWidth="md"
        actions={
          <>
            <Button onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button variant="contained" onClick={handleEditSubmit} disabled={submitting}>
              {submitting ? <CircularProgress size={20} /> : 'Update Student'}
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
        title="Delete Student"
        message={`Are you sure you want to delete student "${selectedStudent?.student_id || ''}"? This action cannot be undone.`}
        confirmText="Delete"
        confirmColor="error"
      />
    </Layout>
  );
};

export default ManageStudentsPage;
