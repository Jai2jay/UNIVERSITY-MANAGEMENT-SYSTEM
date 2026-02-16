import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  CircularProgress,
  Alert,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Radio,
  RadioGroup,
  FormControlLabel,
  Chip,
} from '@mui/material';
import {
  Send as SendIcon,
  CheckCircle as CheckCircleIcon,
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import Layout from '../../components/common/Layout';
import { useAuth } from '../../context/AuthContext';
import facultyService from '../../api/facultyService';

const STATUS_OPTIONS = ['Present', 'Absent', 'Late', 'Excused'];

const statusColor = {
  Present: 'success',
  Absent: 'error',
  Late: 'warning',
  Excused: 'info',
};

const MarkAttendancePage = () => {
  const { user } = useAuth();

  // Courses
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState('');
  const [coursesLoading, setCoursesLoading] = useState(true);

  // Date
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);

  // Students
  const [students, setStudents] = useState([]);
  const [studentsLoading, setStudentsLoading] = useState(false);

  // Attendance records keyed by student id
  const [attendance, setAttendance] = useState({});
  const [remarks, setRemarks] = useState({});

  // Submission
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  // Fetch faculty courses
  useEffect(() => {
    const fetchCourses = async () => {
      try {
        setCoursesLoading(true);
        const data = await facultyService.getFacultyCourses(user.profile_id);
        const list = Array.isArray(data) ? data : data?.results || data?.courses || [];
        setCourses(list);
      } catch (err) {
        toast.error('Failed to load courses');
      } finally {
        setCoursesLoading(false);
      }
    };

    if (user?.id) {
      fetchCourses();
    }
  }, [user?.id]);

  // Fetch students when course changes
  useEffect(() => {
    if (!selectedCourse) {
      setStudents([]);
      setAttendance({});
      setRemarks({});
      return;
    }

    const fetchStudents = async () => {
      try {
        setStudentsLoading(true);
        setError(null);
        const data = await facultyService.getCourseStudents(user.profile_id);
        const allStudents = Array.isArray(data) ? data : data?.results || data?.students || [];

        // Filter students for the selected course
        const courseObj = courses.find(
          (c) => String(c.id) === String(selectedCourse)
        );
        const filtered = allStudents.filter(
          (s) =>
            s.course_allocation_id === courseObj?.id ||
            s.course_id === courseObj?.course_id ||
            s.course_code === courseObj?.course_code
        );
        const studentList = filtered.length > 0 ? filtered : allStudents;
        setStudents(studentList);

        // Initialize attendance as Present for all students
        const initialAttendance = {};
        const initialRemarks = {};
        studentList.forEach((s) => {
          const key = s.student_id || s.id;
          initialAttendance[key] = 'Present';
          initialRemarks[key] = '';
        });
        setAttendance(initialAttendance);
        setRemarks(initialRemarks);
      } catch (err) {
        const message = err.response?.data?.message || 'Failed to load students';
        setError(message);
        toast.error(message);
        setStudents([]);
      } finally {
        setStudentsLoading(false);
      }
    };

    fetchStudents();
  }, [selectedCourse, user?.id, courses]);

  const handleStatusChange = useCallback((studentKey, status) => {
    setAttendance((prev) => ({ ...prev, [studentKey]: status }));
  }, []);

  const handleRemarkChange = useCallback((studentKey, value) => {
    setRemarks((prev) => ({ ...prev, [studentKey]: value }));
  }, []);

  const handleSubmit = async () => {
    if (!selectedCourse) {
      toast.error('Please select a course');
      return;
    }
    if (!date) {
      toast.error('Please select a date');
      return;
    }
    if (students.length === 0) {
      toast.error('No students to mark attendance for');
      return;
    }

    const attendance_records = students.map((s) => {
      const key = s.student_id || s.id;
      return {
        student_id: key,
        status: attendance[key] || 'Present',
        remarks: remarks[key] || '',
      };
    });

    try {
      setSubmitting(true);
      await facultyService.markAttendance(user.profile_id, {
        course_allocation_id: selectedCourse,
        date,
        attendance_records,
      });
      toast.success('Attendance marked successfully!');
    } catch (err) {
      const message = err.response?.data?.message || 'Failed to mark attendance';
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const markAllAs = (status) => {
    const updated = {};
    students.forEach((s) => {
      const key = s.student_id || s.id;
      updated[key] = status;
    });
    setAttendance(updated);
  };

  return (
    <Layout>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" fontWeight="bold" gutterBottom>
          Mark Attendance
        </Typography>

        {/* Controls */}
        <Card sx={{ mb: 3 }}>
          <CardContent
            sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}
          >
            <FormControl size="small" sx={{ minWidth: 280 }}>
              <InputLabel>Select Course</InputLabel>
              <Select
                value={selectedCourse}
                label="Select Course"
                onChange={(e) => setSelectedCourse(e.target.value)}
                disabled={coursesLoading}
              >
                <MenuItem value="">
                  <em>Select a course</em>
                </MenuItem>
                {courses.map((course) => (
                  <MenuItem key={course.id} value={course.id}>
                    {course.course_name || course.name} — {course.course_code || course.code}
                    {course.section ? ` (${course.section})` : ''}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <TextField
              label="Date"
              type="date"
              size="small"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              sx={{ minWidth: 180 }}
            />
          </CardContent>
        </Card>

        {/* Error */}
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {/* Loading */}
        {studentsLoading && (
          <Box display="flex" justifyContent="center" py={4}>
            <CircularProgress />
          </Box>
        )}

        {/* Students Table */}
        {!studentsLoading && selectedCourse && students.length > 0 && (
          <>
            {/* Quick mark all buttons */}
            <Box sx={{ mb: 2, display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
              <Typography variant="body2" color="text.secondary" sx={{ mr: 1 }}>
                Mark all as:
              </Typography>
              {STATUS_OPTIONS.map((status) => (
                <Chip
                  key={status}
                  label={status}
                  color={statusColor[status]}
                  variant="outlined"
                  size="small"
                  onClick={() => markAllAs(status)}
                  clickable
                />
              ))}
            </Box>

            <TableContainer component={Paper}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 'bold' }}>#</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>Student ID</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>Name</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>Status</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>Remarks</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {students.map((student, idx) => {
                    const key = student.student_id || student.id;
                    const name = [student.first_name, student.last_name]
                      .filter(Boolean)
                      .join(' ') || student.name || '—';

                    return (
                      <TableRow key={key} hover>
                        <TableCell>{idx + 1}</TableCell>
                        <TableCell>{student.student_id || student.id}</TableCell>
                        <TableCell>{name}</TableCell>
                        <TableCell>
                          <RadioGroup
                            row
                            value={attendance[key] || 'Present'}
                            onChange={(e) => handleStatusChange(key, e.target.value)}
                          >
                            {STATUS_OPTIONS.map((status) => (
                              <FormControlLabel
                                key={status}
                                value={status}
                                control={
                                  <Radio
                                    size="small"
                                    color={statusColor[status] || 'default'}
                                  />
                                }
                                label={
                                  <Typography variant="body2">{status}</Typography>
                                }
                              />
                            ))}
                          </RadioGroup>
                        </TableCell>
                        <TableCell>
                          <TextField
                            size="small"
                            placeholder="Remarks"
                            value={remarks[key] || ''}
                            onChange={(e) => handleRemarkChange(key, e.target.value)}
                            variant="outlined"
                            sx={{ minWidth: 150 }}
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>

            {/* Submit */}
            <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end' }}>
              <Button
                variant="contained"
                size="large"
                startIcon={submitting ? <CircularProgress size={20} color="inherit" /> : <SendIcon />}
                onClick={handleSubmit}
                disabled={submitting}
              >
                {submitting ? 'Submitting...' : 'Submit Attendance'}
              </Button>
            </Box>
          </>
        )}

        {/* No students message */}
        {!studentsLoading && selectedCourse && students.length === 0 && !error && (
          <Alert severity="info">No students found for the selected course.</Alert>
        )}

        {/* No course selected */}
        {!selectedCourse && !coursesLoading && (
          <Alert severity="info" icon={<CheckCircleIcon />}>
            Please select a course to mark attendance.
          </Alert>
        )}
      </Box>
    </Layout>
  );
};

export default MarkAttendancePage;
