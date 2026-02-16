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
  Paper,
  Divider,
  IconButton,
  Tooltip,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import { Add, Delete, Refresh, Schedule, PlayArrow } from '@mui/icons-material';
import { toast } from 'react-toastify';
import Layout from '../../components/common/Layout';
import DataTable from '../../components/common/DataTable';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import examService from '../../api/examService';
import courseService from '../../api/courseService';
import timetableService from '../../api/timetableService';

const CURRENT_YEAR = new Date().getFullYear();
const ACADEMIC_YEARS = Array.from({ length: 5 }, (_, i) => {
  const y = CURRENT_YEAR - 2 + i;
  return `${y}-${y + 1}`;
});
const SEMESTER_OPTIONS = ['Odd', 'Even'];
const EXAM_TYPES = ['Mid-Term', 'End-Term', 'Quiz', 'Assignment'];

const DEFAULT_EXAM_SLOTS = [
  { start_time: '09:30', end_time: '12:30' },
  { start_time: '14:00', end_time: '17:00' },
];

const INITIAL_EXAM_FORM = {
  course: '',
  exam_type: 'Mid-Term',
  date: '',
  start_time: '09:30',
  end_time: '12:30',
  room: '',
  max_marks: 100,
  academic_year: ACADEMIC_YEARS[2] || '',
  semester: 'Odd',
};

const ExamSchedulingPage = () => {
  const [exams, setExams] = useState([]);
  const [courses, setCourses] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [selectedExam, setSelectedExam] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Schedule generation form
  const [scheduleForm, setScheduleForm] = useState({
    academic_year: ACADEMIC_YEARS[2] || '',
    semester: 'Odd',
    exam_type: 'Mid-Term',
    start_date: '',
    end_date: '',
  });
  const [examSlots, setExamSlots] = useState(DEFAULT_EXAM_SLOTS);
  const [generatedSchedule, setGeneratedSchedule] = useState(null);

  // Manual exam form
  const [examForm, setExamForm] = useState(INITIAL_EXAM_FORM);

  const fetchExams = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await examService.getAllExams();
      setExams(Array.isArray(response) ? response : response.results || []);
    } catch (err) {
      setError('Failed to load exams.');
      toast.error('Failed to load exams.');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchDropdowns = useCallback(async () => {
    try {
      const [coursesRes, roomsRes] = await Promise.all([
        courseService.getAllCourses(),
        timetableService.getAllRooms(),
      ]);
      setCourses(Array.isArray(coursesRes) ? coursesRes : coursesRes.results || []);
      setRooms(Array.isArray(roomsRes) ? roomsRes : roomsRes.results || []);
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    fetchExams();
    fetchDropdowns();
  }, [fetchExams, fetchDropdowns]);

  const handleScheduleFormChange = (e) => {
    const { name, value } = e.target;
    setScheduleForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleExamSlotChange = (index, field, value) => {
    setExamSlots((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const addExamSlot = () => {
    setExamSlots((prev) => [...prev, { start_time: '', end_time: '' }]);
  };

  const removeExamSlot = (index) => {
    setExamSlots((prev) => prev.filter((_, i) => i !== index));
  };

  const handleGenerateSchedule = async () => {
    if (!scheduleForm.start_date || !scheduleForm.end_date) {
      toast.warning('Please set start and end dates.');
      return;
    }
    if (examSlots.length === 0 || examSlots.some((s) => !s.start_time || !s.end_time)) {
      toast.warning('Please configure exam time slots properly.');
      return;
    }

    try {
      setGenerating(true);
      const payload = {
        ...scheduleForm,
        time_slots: examSlots,
      };
      const response = await examService.generateSchedule(payload);
      setGeneratedSchedule(response?.schedule || response?.exams || response);
      toast.success('Exam schedule generated successfully!');
      fetchExams();
    } catch (err) {
      toast.error('Failed to generate exam schedule.');
    } finally {
      setGenerating(false);
    }
  };

  const handleExamFormChange = (e) => {
    const { name, value } = e.target;
    setExamForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleAddExam = () => {
    setExamForm(INITIAL_EXAM_FORM);
    setAddOpen(true);
  };

  const handleAddExamSubmit = async () => {
    try {
      setSubmitting(true);
      await examService.createExam(examForm);
      toast.success('Exam created successfully!');
      setAddOpen(false);
      fetchExams();
    } catch (err) {
      toast.error('Failed to create exam.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteClick = (exam) => {
    setSelectedExam(exam);
    setDeleteOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!selectedExam) return;
    try {
      await examService.deleteExam(selectedExam.id);
      toast.success('Exam deleted successfully!');
      setDeleteOpen(false);
      fetchExams();
    } catch (err) {
      toast.error('Failed to delete exam.');
    }
  };

  const examColumns = [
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
      field: 'exam_type',
      headerName: 'Type',
      renderCell: (row) => (
        <Chip
          label={row.exam_type}
          size="small"
          color={
            row.exam_type === 'End-Term'
              ? 'error'
              : row.exam_type === 'Mid-Term'
              ? 'warning'
              : 'default'
          }
          variant="outlined"
        />
      ),
    },
    { field: 'date', headerName: 'Date' },
    {
      field: 'time',
      headerName: 'Time',
      renderCell: (row) => `${row.start_time || ''} - ${row.end_time || ''}`,
    },
    {
      field: 'room',
      headerName: 'Room',
      renderCell: (row) => row.room_number || row.room?.room_number || '—',
    },
    { field: 'max_marks', headerName: 'Max Marks' },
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

  return (
    <Layout>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" fontWeight={700} gutterBottom>
          Exam Scheduling
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Generate and manage exam schedules.
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Grid container spacing={3}>
        {/* Schedule Generation */}
        <Grid item xs={12} lg={6}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              <Schedule sx={{ mr: 1, verticalAlign: 'middle' }} />
              Generate Exam Schedule
            </Typography>
            <Divider sx={{ mb: 2 }} />

            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  select
                  label="Academic Year"
                  name="academic_year"
                  value={scheduleForm.academic_year}
                  onChange={handleScheduleFormChange}
                  size="small"
                >
                  {ACADEMIC_YEARS.map((y) => (
                    <MenuItem key={y} value={y}>{y}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  select
                  label="Semester"
                  name="semester"
                  value={scheduleForm.semester}
                  onChange={handleScheduleFormChange}
                  size="small"
                >
                  {SEMESTER_OPTIONS.map((s) => (
                    <MenuItem key={s} value={s}>{s}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  select
                  label="Exam Type"
                  name="exam_type"
                  value={scheduleForm.exam_type}
                  onChange={handleScheduleFormChange}
                  size="small"
                >
                  {EXAM_TYPES.map((t) => (
                    <MenuItem key={t} value={t}>{t}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Start Date"
                  name="start_date"
                  type="date"
                  value={scheduleForm.start_date}
                  onChange={handleScheduleFormChange}
                  InputLabelProps={{ shrink: true }}
                  size="small"
                  required
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="End Date"
                  name="end_date"
                  type="date"
                  value={scheduleForm.end_date}
                  onChange={handleScheduleFormChange}
                  InputLabelProps={{ shrink: true }}
                  size="small"
                  required
                />
              </Grid>
            </Grid>

            {/* Exam Time Slots */}
            <Typography variant="subtitle1" fontWeight={600} sx={{ mt: 3, mb: 1 }}>
              Exam Time Slots
            </Typography>
            {examSlots.map((slot, index) => (
              <Grid container spacing={1} key={index} sx={{ mb: 1 }} alignItems="center">
                <Grid item xs={5}>
                  <TextField
                    fullWidth
                    label="Start"
                    type="time"
                    value={slot.start_time}
                    onChange={(e) => handleExamSlotChange(index, 'start_time', e.target.value)}
                    InputLabelProps={{ shrink: true }}
                    size="small"
                  />
                </Grid>
                <Grid item xs={5}>
                  <TextField
                    fullWidth
                    label="End"
                    type="time"
                    value={slot.end_time}
                    onChange={(e) => handleExamSlotChange(index, 'end_time', e.target.value)}
                    InputLabelProps={{ shrink: true }}
                    size="small"
                  />
                </Grid>
                <Grid item xs={2}>
                  <IconButton
                    color="error"
                    onClick={() => removeExamSlot(index)}
                    disabled={examSlots.length === 1}
                    size="small"
                  >
                    <Delete />
                  </IconButton>
                </Grid>
              </Grid>
            ))}
            <Button variant="text" startIcon={<Add />} onClick={addExamSlot} size="small" sx={{ mt: 1 }}>
              Add Slot
            </Button>

            <Divider sx={{ my: 2 }} />

            <Button
              variant="contained"
              fullWidth
              size="large"
              startIcon={generating ? <CircularProgress size={20} color="inherit" /> : <PlayArrow />}
              onClick={handleGenerateSchedule}
              disabled={generating}
            >
              {generating ? 'Generating...' : 'Generate Exam Schedule'}
            </Button>
          </Paper>
        </Grid>

        {/* Manual Exam Creation & Generated Schedule View */}
        <Grid item xs={12} lg={6}>
          <Paper sx={{ p: 3, mb: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6">Manual Exam Creation</Typography>
              <Button variant="outlined" startIcon={<Add />} onClick={handleAddExam} size="small">
                Create Exam
              </Button>
            </Box>
            <Typography variant="body2" color="text.secondary">
              Create individual exams manually using the button above.
            </Typography>
          </Paper>

          {/* Generated Schedule Preview */}
          {generatedSchedule && (
            <Paper sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom>
                Generated Schedule Preview
              </Typography>
              <Divider sx={{ mb: 2 }} />
              {Array.isArray(generatedSchedule) && generatedSchedule.length > 0 ? (
                <TableContainer sx={{ maxHeight: 400 }}>
                  <Table size="small" stickyHeader>
                    <TableHead>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 'bold' }}>Date</TableCell>
                        <TableCell sx={{ fontWeight: 'bold' }}>Time</TableCell>
                        <TableCell sx={{ fontWeight: 'bold' }}>Course</TableCell>
                        <TableCell sx={{ fontWeight: 'bold' }}>Room</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {generatedSchedule.map((item, idx) => (
                        <TableRow key={idx} hover>
                          <TableCell>{item.date}</TableCell>
                          <TableCell>{item.start_time} - {item.end_time}</TableCell>
                          <TableCell>{item.course_code || item.course_name || '—'}</TableCell>
                          <TableCell>{item.room_number || '—'}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  Schedule data is not in list format. Check the console for details.
                </Typography>
              )}
            </Paper>
          )}
        </Grid>
      </Grid>

      {/* Existing Exams Table */}
      <Box sx={{ mt: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h6">All Exams</Typography>
          <Button variant="outlined" startIcon={<Refresh />} onClick={fetchExams} size="small">
            Refresh
          </Button>
        </Box>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress />
          </Box>
        ) : (
          <DataTable
            columns={examColumns}
            data={exams}
            title={`Exams (${exams.length})`}
            searchable
            searchFields={['course_code', 'course_name', 'exam_type', 'date']}
          />
        )}
      </Box>

      {/* Add Exam Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Create Exam"
        maxWidth="sm"
        actions={
          <>
            <Button onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button variant="contained" onClick={handleAddExamSubmit} disabled={submitting}>
              {submitting ? <CircularProgress size={20} /> : 'Create'}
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
              value={examForm.course}
              onChange={handleExamFormChange}
              required
              size="small"
            >
              {courses.map((c) => (
                <MenuItem key={c.id} value={c.id}>
                  {c.course_code} - {c.course_name}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              select
              label="Exam Type"
              name="exam_type"
              value={examForm.exam_type}
              onChange={handleExamFormChange}
              required
              size="small"
            >
              {EXAM_TYPES.map((t) => (
                <MenuItem key={t} value={t}>{t}</MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Date"
              name="date"
              type="date"
              value={examForm.date}
              onChange={handleExamFormChange}
              InputLabelProps={{ shrink: true }}
              required
              size="small"
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Start Time"
              name="start_time"
              type="time"
              value={examForm.start_time}
              onChange={handleExamFormChange}
              InputLabelProps={{ shrink: true }}
              size="small"
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="End Time"
              name="end_time"
              type="time"
              value={examForm.end_time}
              onChange={handleExamFormChange}
              InputLabelProps={{ shrink: true }}
              size="small"
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              select
              label="Room"
              name="room"
              value={examForm.room}
              onChange={handleExamFormChange}
              size="small"
            >
              {rooms.map((r) => (
                <MenuItem key={r.id} value={r.id}>
                  {r.room_number} - {r.room_name || r.building}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Max Marks"
              name="max_marks"
              type="number"
              value={examForm.max_marks}
              onChange={handleExamFormChange}
              size="small"
              inputProps={{ min: 0 }}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              select
              label="Academic Year"
              name="academic_year"
              value={examForm.academic_year}
              onChange={handleExamFormChange}
              size="small"
            >
              {ACADEMIC_YEARS.map((y) => (
                <MenuItem key={y} value={y}>{y}</MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              select
              label="Semester"
              name="semester"
              value={examForm.semester}
              onChange={handleExamFormChange}
              size="small"
            >
              {SEMESTER_OPTIONS.map((s) => (
                <MenuItem key={s} value={s}>{s}</MenuItem>
              ))}
            </TextField>
          </Grid>
        </Grid>
      </Modal>

      {/* Delete Confirm Dialog */}
      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDeleteConfirm}
        title="Delete Exam"
        message="Are you sure you want to delete this exam? This action cannot be undone."
        confirmText="Delete"
        confirmColor="error"
      />
    </Layout>
  );
};

export default ExamSchedulingPage;
