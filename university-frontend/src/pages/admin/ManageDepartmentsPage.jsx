import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Typography,
  Button,
  CircularProgress,
  Alert,
  TextField,
  Grid,
  IconButton,
  Tooltip,
} from '@mui/material';
import { Add, Edit, Delete, Refresh } from '@mui/icons-material';
import { toast } from 'react-toastify';
import { validateForm, required } from '../../utils/validators';
import Layout from '../../components/common/Layout';
import DataTable from '../../components/common/DataTable';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import departmentService from '../../api/departmentService';

const INITIAL_FORM = {
  department_code: '',
  department_name: '',
  building: '',
  floor: '',
  hod_name: '',
  established_year: '',
  description: '',
};

const ManageDepartmentsPage = () => {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [selectedDept, setSelectedDept] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState({});

  const fetchDepartments = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await departmentService.getAllDepartments();
      const depts = Array.isArray(response) ? response : response.results || [];
      setDepartments(depts);
    } catch (err) {
      setError('Failed to load departments.');
      toast.error('Failed to load departments.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDepartments();
  }, [fetchDepartments]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setFormErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const handleAdd = () => {
    setFormData(INITIAL_FORM);
    setFormErrors({});
    setAddOpen(true);
  };

  const handleEdit = (dept) => {
    setSelectedDept(dept);
    setFormData({
      department_code: dept.department_code || '',
      department_name: dept.department_name || dept.name || '',
      building: dept.building || '',
      floor: dept.floor || '',
      hod_name: dept.hod_name || '',
      established_year: dept.established_year || '',
      description: dept.description || '',
    });
    setFormErrors({});
    setEditOpen(true);
  };

  const handleDeleteClick = (dept) => {
    setSelectedDept(dept);
    setDeleteOpen(true);
  };

  const validateDeptForm = () => {
    const rules = {
      department_code: [required],
      department_name: [required],
    };
    const errors = validateForm(formData, rules);
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleAddSubmit = async () => {
    if (!validateDeptForm()) return;
    try {
      setSubmitting(true);
      await departmentService.createDepartment(formData);
      toast.success('Department added successfully!');
      setAddOpen(false);
      fetchDepartments();
    } catch (err) {
      toast.error('Failed to add department.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async () => {
    if (!selectedDept) return;
    if (!validateDeptForm()) return;
    try {
      setSubmitting(true);
      await departmentService.updateDepartment(selectedDept.id, formData);
      toast.success('Department updated successfully!');
      setEditOpen(false);
      fetchDepartments();
    } catch (err) {
      toast.error('Failed to update department.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!selectedDept) return;
    try {
      await departmentService.deleteDepartment(selectedDept.id);
      toast.success('Department deleted successfully!');
      setDeleteOpen(false);
      fetchDepartments();
    } catch (err) {
      toast.error('Failed to delete department.');
    }
  };

  const columns = [
    { field: 'department_code', headerName: 'Department Code' },
    {
      field: 'department_name',
      headerName: 'Department Name',
      renderCell: (row) => row.department_name || row.name || '—',
    },
    { field: 'building', headerName: 'Building' },
    { field: 'hod_name', headerName: 'HOD Name' },
    {
      field: 'total_students',
      headerName: 'Students',
      renderCell: (row) => row.total_students ?? '—',
    },
    {
      field: 'total_faculty',
      headerName: 'Faculty',
      renderCell: (row) => row.total_faculty ?? '—',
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
          label="Department Code"
          name="department_code"
          value={formData.department_code}
          onChange={handleChange}
          required
          size="small"
          disabled={isEdit}
          error={!!formErrors.department_code}
          helperText={formErrors.department_code}
        />
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          fullWidth
          label="Department Name"
          name="department_name"
          value={formData.department_name}
          onChange={handleChange}
          required
          size="small"
          error={!!formErrors.department_name}
          helperText={formErrors.department_name}
        />
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          fullWidth
          label="Building"
          name="building"
          value={formData.building}
          onChange={handleChange}
          size="small"
        />
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          fullWidth
          label="Floor"
          name="floor"
          value={formData.floor}
          onChange={handleChange}
          size="small"
        />
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          fullWidth
          label="HOD Name"
          name="hod_name"
          value={formData.hod_name}
          onChange={handleChange}
          size="small"
        />
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          fullWidth
          label="Established Year"
          name="established_year"
          value={formData.established_year}
          onChange={handleChange}
          type="number"
          size="small"
        />
      </Grid>
      <Grid item xs={12}>
        <TextField
          fullWidth
          label="Description"
          name="description"
          value={formData.description}
          onChange={handleChange}
          multiline
          rows={3}
          size="small"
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
          Manage Departments
        </Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button variant="outlined" startIcon={<Refresh />} onClick={fetchDepartments}>
            Refresh
          </Button>
          <Button variant="contained" startIcon={<Add />} onClick={handleAdd}>
            Add Department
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
        data={departments}
        title={`Departments (${departments.length})`}
        searchable
        searchFields={['department_code', 'department_name', 'building', 'hod_name']}
      />

      {/* Add Department Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Department"
        maxWidth="sm"
        actions={
          <>
            <Button onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button variant="contained" onClick={handleAddSubmit} disabled={submitting}>
              {submitting ? <CircularProgress size={20} /> : 'Add Department'}
            </Button>
          </>
        }
      >
        {renderForm(false)}
      </Modal>

      {/* Edit Department Modal */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit Department"
        maxWidth="sm"
        actions={
          <>
            <Button onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button variant="contained" onClick={handleEditSubmit} disabled={submitting}>
              {submitting ? <CircularProgress size={20} /> : 'Update Department'}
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
        title="Delete Department"
        message={`Are you sure you want to delete "${selectedDept?.department_name || selectedDept?.name || ''}"? This will affect all associated students and faculty.`}
        confirmText="Delete"
        confirmColor="error"
      />
    </Layout>
  );
};

export default ManageDepartmentsPage;
