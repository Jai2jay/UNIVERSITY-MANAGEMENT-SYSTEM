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
import { Add, Edit, Delete, Refresh, FilterList } from '@mui/icons-material';
import { toast } from 'react-toastify';
import { validateForm, required } from '../../utils/validators';
import Layout from '../../components/common/Layout';
import DataTable from '../../components/common/DataTable';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import courseService from '../../api/courseService';
import departmentService from '../../api/departmentService';

const INITIAL_FORM = {
  course_code: '',
  course_name: '',
  course_type: 'Theory',
  credits: '',
  semester: '',
  department: '',
  is_elective: false,
  description: '',
  syllabus: '',
  hours_per_week: '',
};

const COURSE_TYPES = ['Theory', 'Lab', 'Tutorial', 'Project'];
const SEMESTER_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8];

const ManageCoursesPage = () => {
  const [courses, setCourses] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [filters, setFilters] = useState({ department: '', semester: '', course_type: '' });
  const [showFilters, setShowFilters] = useState(false);

  const fetchCourses = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const params = {};
      if (filters.department) params.department = filters.department;
      if (filters.semester) params.semester = filters.semester;
      if (filters.course_type) params.course_type = filters.course_type;
      const response = await courseService.getAllCourses(params);
      setCourses(Array.isArray(response) ? response : response.results || []);
    } catch (err) {
      setError('Failed to load courses.');
      toast.error('Failed to load courses.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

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
    fetchCourses();
    fetchDepartments();
  }, [fetchCourses, fetchDepartments]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    setFormErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const clearFilters = () => {
    setFilters({ department: '', semester: '', course_type: '' });
  };

  const handleAdd = () => {
    setFormData(INITIAL_FORM);
    setFormErrors({});
    setAddOpen(true);
  };

  const handleEdit = (course) => {
    setSelectedCourse(course);
    setFormData({
      course_code: course.course_code || '',
      course_name: course.course_name || '',
      course_type: course.course_type || 'Theory',
      credits: course.credits || '',
      semester: course.semester || '',
      department: course.department?.id || course.department || '',
      is_elective: course.is_elective ?? false,
      description: course.description || '',
      syllabus: course.syllabus || '',
      hours_per_week: course.hours_per_week || '',
    });
    setFormErrors({});
    setEditOpen(true);
  };

  const handleDeleteClick = (course) => {
    setSelectedCourse(course);
    setDeleteOpen(true);
  };

  const validateCourseForm = () => {
    const rules = {
      course_code: [required],
      course_name: [required],
      course_type: [required],
      credits: [required],
      semester: [required],
      department: [required],
    };
    const errors = validateForm(formData, rules);
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleAddSubmit = async () => {
    if (!validateCourseForm()) return;
    try {
      setSubmitting(true);
      await courseService.createCourse(formData);
      toast.success('Course added successfully!');
      setAddOpen(false);
      fetchCourses();
    } catch (err) {
      toast.error('Failed to add course.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async () => {
    if (!selectedCourse) return;
    if (!validateCourseForm()) return;
    try {
      setSubmitting(true);
      await courseService.updateCourse(selectedCourse.id, formData);
      toast.success('Course updated successfully!');
      setEditOpen(false);
      fetchCourses();
    } catch (err) {
      toast.error('Failed to update course.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!selectedCourse) return;
    try {
      await courseService.deleteCourse(selectedCourse.id);
      toast.success('Course deleted successfully!');
      setDeleteOpen(false);
      fetchCourses();
    } catch (err) {
      toast.error('Failed to delete course.');
    }
  };

  const columns = [
    { field: 'course_code', headerName: 'Course Code' },
    { field: 'course_name', headerName: 'Course Name' },
    {
      field: 'course_type',
      headerName: 'Type',
      renderCell: (row) => (
        <Chip
          label={row.course_type}
          size="small"
          color={row.course_type === 'Lab' ? 'success' : row.course_type === 'Theory' ? 'primary' : 'default'}
          variant="outlined"
        />
      ),
    },
    { field: 'credits', headerName: 'Credits' },
    { field: 'semester', headerName: 'Semester' },
    {
      field: 'department',
      headerName: 'Department',
      renderCell: (row) =>
        typeof row.department === 'object'
          ? row.department?.department_name || row.department?.name || '—'
          : row.department_name || row.department || '—',
    },
    {
      field: 'is_elective',
      headerName: 'Elective',
      renderCell: (row) => (
        <Chip
          label={row.is_elective ? 'Yes' : 'No'}
          size="small"
          color={row.is_elective ? 'warning' : 'default'}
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
          label="Course Code"
          name="course_code"
          value={formData.course_code}
          onChange={handleChange}
          required
          size="small"
          disabled={isEdit}
          error={!!formErrors.course_code}
          helperText={formErrors.course_code}
        />
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          fullWidth
          label="Course Name"
          name="course_name"
          value={formData.course_name}
          onChange={handleChange}
          required
          size="small"
          error={!!formErrors.course_name}
          helperText={formErrors.course_name}
        />
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          fullWidth
          select
          label="Course Type"
          name="course_type"
          value={formData.course_type}
          onChange={handleChange}
          required
          size="small"
          error={!!formErrors.course_type}
          helperText={formErrors.course_type}
        >
          {COURSE_TYPES.map((t) => (
            <MenuItem key={t} value={t}>
              {t}
            </MenuItem>
          ))}
        </TextField>
      </Grid>
      <Grid item xs={12} sm={3}>
        <TextField
          fullWidth
          label="Credits"
          name="credits"
          value={formData.credits}
          onChange={handleChange}
          type="number"
          required
          size="small"
          inputProps={{ min: 1, max: 10 }}
          error={!!formErrors.credits}
          helperText={formErrors.credits}
        />
      </Grid>
      <Grid item xs={12} sm={3}>
        <TextField
          fullWidth
          select
          label="Semester"
          name="semester"
          value={formData.semester}
          onChange={handleChange}
          required
          size="small"
          error={!!formErrors.semester}
          helperText={formErrors.semester}
        >
          {SEMESTER_OPTIONS.map((s) => (
            <MenuItem key={s} value={s}>
              Semester {s}
            </MenuItem>
          ))}
        </TextField>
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
          label="Hours/Week"
          name="hours_per_week"
          value={formData.hours_per_week}
          onChange={handleChange}
          type="number"
          size="small"
          inputProps={{ min: 1, max: 20 }}
        />
      </Grid>
      <Grid item xs={12} sm={3}>
        <FormControlLabel
          control={
            <Switch
              checked={formData.is_elective}
              onChange={(e) => setFormData((prev) => ({ ...prev, is_elective: e.target.checked }))}
              name="is_elective"
            />
          }
          label="Elective"
          sx={{ mt: 1 }}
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
          rows={2}
          size="small"
        />
      </Grid>
    </Grid>
  );

  if (loading && !courses.length) {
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
          Manage Courses
        </Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            variant="outlined"
            startIcon={<FilterList />}
            onClick={() => setShowFilters(!showFilters)}
          >
            Filters
          </Button>
          <Button variant="outlined" startIcon={<Refresh />} onClick={fetchCourses}>
            Refresh
          </Button>
          <Button variant="contained" startIcon={<Add />} onClick={handleAdd}>
            Add Course
          </Button>
        </Box>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {showFilters && (
        <Box sx={{ mb: 3, p: 2, bgcolor: 'background.paper', borderRadius: 1, border: '1px solid', borderColor: 'divider' }}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                select
                label="Department"
                name="department"
                value={filters.department}
                onChange={handleFilterChange}
                size="small"
              >
                <MenuItem value="">All Departments</MenuItem>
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
                label="Semester"
                name="semester"
                value={filters.semester}
                onChange={handleFilterChange}
                size="small"
              >
                <MenuItem value="">All Semesters</MenuItem>
                {SEMESTER_OPTIONS.map((s) => (
                  <MenuItem key={s} value={s}>
                    Semester {s}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} sm={3}>
              <TextField
                fullWidth
                select
                label="Course Type"
                name="course_type"
                value={filters.course_type}
                onChange={handleFilterChange}
                size="small"
              >
                <MenuItem value="">All Types</MenuItem>
                {COURSE_TYPES.map((t) => (
                  <MenuItem key={t} value={t}>
                    {t}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} sm={2}>
              <Button fullWidth variant="text" onClick={clearFilters}>
                Clear
              </Button>
            </Grid>
          </Grid>
        </Box>
      )}

      <DataTable
        columns={columns}
        data={courses}
        title={`Courses (${courses.length})`}
        searchable
        searchFields={['course_code', 'course_name', 'course_type']}
      />

      {/* Add Course Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Course"
        maxWidth="md"
        actions={
          <>
            <Button onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button variant="contained" onClick={handleAddSubmit} disabled={submitting}>
              {submitting ? <CircularProgress size={20} /> : 'Add Course'}
            </Button>
          </>
        }
      >
        {renderForm(false)}
      </Modal>

      {/* Edit Course Modal */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit Course"
        maxWidth="md"
        actions={
          <>
            <Button onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button variant="contained" onClick={handleEditSubmit} disabled={submitting}>
              {submitting ? <CircularProgress size={20} /> : 'Update Course'}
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
        title="Delete Course"
        message={`Are you sure you want to delete "${selectedCourse?.course_code} - ${selectedCourse?.course_name || ''}"?`}
        confirmText="Delete"
        confirmColor="error"
      />
    </Layout>
  );
};

export default ManageCoursesPage;
