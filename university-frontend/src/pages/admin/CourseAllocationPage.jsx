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
  IconButton,
  Tooltip,
  Chip,
  Divider,
} from '@mui/material';
import { Add, Delete, Refresh, CloudUpload } from '@mui/icons-material';
import { toast } from 'react-toastify';
import Layout from '../../components/common/Layout';
import DataTable from '../../components/common/DataTable';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import courseService from '../../api/courseService';
import facultyService from '../../api/facultyService';

const CURRENT_YEAR = new Date().getFullYear();
const ACADEMIC_YEARS = Array.from({ length: 5 }, (_, i) => {
  const y = CURRENT_YEAR - 2 + i;
  return `${y}-${y + 1}`;
});
const SEMESTER_OPTIONS = ['Odd', 'Even'];
const YEAR_OPTIONS = [1, 2, 3, 4];
const SECTION_OPTIONS = ['A', 'B', 'C', 'D', 'E'];

const CourseAllocationPage = () => {
  const [allocations, setAllocations] = useState([]);
  const [courses, setCourses] = useState([]);
  const [facultyList, setFacultyList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [addOpen, setAddOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [selectedAllocation, setSelectedAllocation] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    course: '',
    faculty: '',
    academic_year: ACADEMIC_YEARS[2] || '',
    semester: 'Odd',
    year: '',
    section: '',
  });

  const [bulkData, setBulkData] = useState({
    academic_year: ACADEMIC_YEARS[2] || '',
    semester: 'Odd',
    allocations: [{ course: '', faculty: '', year: '', section: '' }],
  });

  const fetchAllocations = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await courseService.getAllAllocations();
      setAllocations(Array.isArray(response) ? response : response.results || []);
    } catch (err) {
      setError('Failed to load allocations.');
      toast.error('Failed to load allocations.');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchDropdowns = useCallback(async () => {
    try {
      const [coursesRes, facultyRes] = await Promise.all([
        courseService.getAllCourses(),
        facultyService.getAllFaculty(),
      ]);
      setCourses(Array.isArray(coursesRes) ? coursesRes : coursesRes.results || []);
      setFacultyList(Array.isArray(facultyRes) ? facultyRes : facultyRes.results || []);
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    fetchAllocations();
    fetchDropdowns();
  }, [fetchAllocations, fetchDropdowns]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleAdd = () => {
    setFormData({
      course: '',
      faculty: '',
      academic_year: ACADEMIC_YEARS[2] || '',
      semester: 'Odd',
      year: '',
      section: '',
    });
    setAddOpen(true);
  };

  const handleDeleteClick = (alloc) => {
    setSelectedAllocation(alloc);
    setDeleteOpen(true);
  };

  const handleAddSubmit = async () => {
    try {
      setSubmitting(true);
      await courseService.createAllocation(formData);
      toast.success('Allocation created successfully!');
      setAddOpen(false);
      fetchAllocations();
    } catch (err) {
      toast.error('Failed to create allocation.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!selectedAllocation) return;
    try {
      await courseService.deleteAllocation(selectedAllocation.id);
      toast.success('Allocation deleted successfully!');
      setDeleteOpen(false);
      fetchAllocations();
    } catch (err) {
      toast.error('Failed to delete allocation.');
    }
  };

  const handleBulkRowChange = (index, field, value) => {
    setBulkData((prev) => {
      const updated = [...prev.allocations];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, allocations: updated };
    });
  };

  const addBulkRow = () => {
    setBulkData((prev) => ({
      ...prev,
      allocations: [...prev.allocations, { course: '', faculty: '', year: '', section: '' }],
    }));
  };

  const removeBulkRow = (index) => {
    setBulkData((prev) => ({
      ...prev,
      allocations: prev.allocations.filter((_, i) => i !== index),
    }));
  };

  const handleBulkSubmit = async () => {
    try {
      setSubmitting(true);
      const payload = {
        academic_year: bulkData.academic_year,
        semester: bulkData.semester,
        allocations: bulkData.allocations.filter((a) => a.course && a.faculty),
      };
      if (payload.allocations.length === 0) {
        toast.warning('Please add at least one valid allocation.');
        return;
      }
      await courseService.bulkAllocate(payload);
      toast.success('Bulk allocation successful!');
      setBulkOpen(false);
      fetchAllocations();
    } catch (err) {
      toast.error('Bulk allocation failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      field: 'course_code',
      headerName: 'Course Code',
      renderCell: (row) => row.course_code || row.course?.course_code || '—',
    },
    {
      field: 'course_name',
      headerName: 'Course Name',
      renderCell: (row) => row.course_name || row.course?.course_name || '—',
    },
    {
      field: 'faculty_name',
      headerName: 'Faculty',
      renderCell: (row) =>
        row.faculty_name ||
        (row.faculty
          ? `${row.faculty.first_name || ''} ${row.faculty.last_name || ''}`.trim()
          : '—'),
    },
    { field: 'academic_year', headerName: 'Academic Year' },
    {
      field: 'semester',
      headerName: 'Semester',
      renderCell: (row) => (
        <Chip label={row.semester} size="small" color={row.semester === 'Odd' ? 'primary' : 'secondary'} variant="outlined" />
      ),
    },
    { field: 'section', headerName: 'Section' },
    {
      field: 'actions',
      headerName: 'Actions',
      sortable: false,
      renderCell: (row) => (
        <Tooltip title="Delete">
          <IconButton size="small" color="error" onClick={() => handleDeleteClick(row)}>
            <Delete fontSize="small" />
          </IconButton>
        </Tooltip>
      ),
    },
  ];

  const getFacultyLabel = (fac) => {
    const name = fac.first_name || fac.user?.first_name
      ? `${fac.first_name || fac.user?.first_name || ''} ${fac.last_name || fac.user?.last_name || ''}`.trim()
      : fac.name || '';
    return `${fac.faculty_id ? fac.faculty_id + ' - ' : ''}${name}`;
  };

  const getCourseLabel = (c) => `${c.course_code} - ${c.course_name}`;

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
          Course Allocation
        </Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button variant="outlined" startIcon={<Refresh />} onClick={fetchAllocations}>
            Refresh
          </Button>
          <Button variant="outlined" startIcon={<CloudUpload />} onClick={() => setBulkOpen(true)}>
            Bulk Allocate
          </Button>
          <Button variant="contained" startIcon={<Add />} onClick={handleAdd}>
            Add Allocation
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
        data={allocations}
        title={`Allocations (${allocations.length})`}
        searchable
        searchFields={['course_code', 'course_name', 'faculty_name', 'academic_year', 'section']}
      />

      {/* Add Allocation Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Course Allocation"
        maxWidth="sm"
        actions={
          <>
            <Button onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button variant="contained" onClick={handleAddSubmit} disabled={submitting}>
              {submitting ? <CircularProgress size={20} /> : 'Allocate'}
            </Button>
          </>
        }
      >
        <Grid container spacing={2}>
          <Grid item xs={12}>
            <TextField
              fullWidth
              select
              label="Course"
              name="course"
              value={formData.course}
              onChange={handleChange}
              required
              size="small"
            >
              {courses.map((c) => (
                <MenuItem key={c.id} value={c.id}>
                  {getCourseLabel(c)}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12}>
            <TextField
              fullWidth
              select
              label="Faculty"
              name="faculty"
              value={formData.faculty}
              onChange={handleChange}
              required
              size="small"
            >
              {facultyList.map((f) => (
                <MenuItem key={f.id} value={f.id}>
                  {getFacultyLabel(f)}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              select
              label="Academic Year"
              name="academic_year"
              value={formData.academic_year}
              onChange={handleChange}
              required
              size="small"
            >
              {ACADEMIC_YEARS.map((y) => (
                <MenuItem key={y} value={y}>
                  {y}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              select
              label="Semester"
              name="semester"
              value={formData.semester}
              onChange={handleChange}
              required
              size="small"
            >
              {SEMESTER_OPTIONS.map((s) => (
                <MenuItem key={s} value={s}>
                  {s}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              select
              label="Year"
              name="year"
              value={formData.year}
              onChange={handleChange}
              size="small"
            >
              {YEAR_OPTIONS.map((y) => (
                <MenuItem key={y} value={y}>
                  Year {y}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              select
              label="Section"
              name="section"
              value={formData.section}
              onChange={handleChange}
              size="small"
            >
              {SECTION_OPTIONS.map((s) => (
                <MenuItem key={s} value={s}>
                  {s}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
        </Grid>
      </Modal>

      {/* Bulk Allocation Modal */}
      <Modal
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        title="Bulk Course Allocation"
        maxWidth="md"
        actions={
          <>
            <Button onClick={() => setBulkOpen(false)}>Cancel</Button>
            <Button variant="contained" onClick={handleBulkSubmit} disabled={submitting}>
              {submitting ? <CircularProgress size={20} /> : 'Submit All'}
            </Button>
          </>
        }
      >
        <Grid container spacing={2} sx={{ mb: 2 }}>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              select
              label="Academic Year"
              value={bulkData.academic_year}
              onChange={(e) => setBulkData((prev) => ({ ...prev, academic_year: e.target.value }))}
              size="small"
            >
              {ACADEMIC_YEARS.map((y) => (
                <MenuItem key={y} value={y}>
                  {y}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              select
              label="Semester"
              value={bulkData.semester}
              onChange={(e) => setBulkData((prev) => ({ ...prev, semester: e.target.value }))}
              size="small"
            >
              {SEMESTER_OPTIONS.map((s) => (
                <MenuItem key={s} value={s}>
                  {s}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
        </Grid>
        <Divider sx={{ mb: 2 }} />
        {bulkData.allocations.map((row, index) => (
          <Grid container spacing={1} key={index} sx={{ mb: 1 }} alignItems="center">
            <Grid item xs={12} sm={3}>
              <TextField
                fullWidth
                select
                label="Course"
                value={row.course}
                onChange={(e) => handleBulkRowChange(index, 'course', e.target.value)}
                size="small"
              >
                {courses.map((c) => (
                  <MenuItem key={c.id} value={c.id}>
                    {c.course_code}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} sm={3}>
              <TextField
                fullWidth
                select
                label="Faculty"
                value={row.faculty}
                onChange={(e) => handleBulkRowChange(index, 'faculty', e.target.value)}
                size="small"
              >
                {facultyList.map((f) => (
                  <MenuItem key={f.id} value={f.id}>
                    {getFacultyLabel(f)}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={6} sm={2}>
              <TextField
                fullWidth
                select
                label="Year"
                value={row.year}
                onChange={(e) => handleBulkRowChange(index, 'year', e.target.value)}
                size="small"
              >
                {YEAR_OPTIONS.map((y) => (
                  <MenuItem key={y} value={y}>
                    {y}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={6} sm={2}>
              <TextField
                fullWidth
                select
                label="Section"
                value={row.section}
                onChange={(e) => handleBulkRowChange(index, 'section', e.target.value)}
                size="small"
              >
                {SECTION_OPTIONS.map((s) => (
                  <MenuItem key={s} value={s}>
                    {s}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} sm={2}>
              <IconButton
                color="error"
                onClick={() => removeBulkRow(index)}
                disabled={bulkData.allocations.length === 1}
              >
                <Delete />
              </IconButton>
            </Grid>
          </Grid>
        ))}
        <Button variant="text" startIcon={<Add />} onClick={addBulkRow} sx={{ mt: 1 }}>
          Add Row
        </Button>
      </Modal>

      {/* Delete Confirm Dialog */}
      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDeleteConfirm}
        title="Delete Allocation"
        message="Are you sure you want to remove this course allocation?"
        confirmText="Delete"
        confirmColor="error"
      />
    </Layout>
  );
};

export default CourseAllocationPage;
