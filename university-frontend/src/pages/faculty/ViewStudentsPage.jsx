import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  CircularProgress,
  Alert,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Card,
  CardContent,
} from '@mui/material';
import { toast } from 'react-toastify';
import Layout from '../../components/common/Layout';
import DataTable from '../../components/common/DataTable';
import { useAuth } from '../../context/AuthContext';
import facultyService from '../../api/facultyService';

const ViewStudentsPage = () => {
  const { user } = useAuth();

  // Courses
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState('');
  const [coursesLoading, setCoursesLoading] = useState(true);

  // Students
  const [allStudents, setAllStudents] = useState([]);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [error, setError] = useState(null);

  // Fetch courses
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
      setAllStudents([]);
      return;
    }

    const fetchStudents = async () => {
      try {
        setStudentsLoading(true);
        setError(null);
        const data = await facultyService.getCourseStudents(user.profile_id);
        const students = Array.isArray(data) ? data : data?.results || data?.students || [];

        // Filter by selected course
        const courseObj = courses.find((c) => String(c.id) === String(selectedCourse));
        const filtered = students.filter(
          (s) =>
            s.course_allocation_id === courseObj?.id ||
            s.course_id === courseObj?.course_id ||
            s.course_code === courseObj?.course_code
        );
        setAllStudents(filtered.length > 0 ? filtered : students);
      } catch (err) {
        const message = err.response?.data?.message || 'Failed to load students';
        setError(message);
        toast.error(message);
        setAllStudents([]);
      } finally {
        setStudentsLoading(false);
      }
    };

    fetchStudents();
  }, [selectedCourse, user?.id, courses]);

  const columns = [
    { field: 'student_id', headerName: 'Student ID', width: 130 },
    {
      field: 'name',
      headerName: 'Name',
      width: 180,
      renderCell: (row) =>
        [row.first_name, row.last_name].filter(Boolean).join(' ') || row.name || '—',
    },
    { field: 'email', headerName: 'Email', width: 220 },
    { field: 'year', headerName: 'Year', width: 80 },
    { field: 'section', headerName: 'Section', width: 100 },
    {
      field: 'attendance_percentage',
      headerName: 'Attendance %',
      width: 130,
      renderCell: (row) => {
        const pct = row.attendance_percentage;
        if (pct === undefined || pct === null) return '—';
        return (
          <Typography
            variant="body2"
            sx={{
              color: pct >= 75 ? 'success.main' : pct >= 50 ? 'warning.main' : 'error.main',
              fontWeight: 600,
            }}
          >
            {Math.round(pct)}%
          </Typography>
        );
      },
    },
  ];

  return (
    <Layout>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" fontWeight="bold" gutterBottom>
          View Students
        </Typography>

        {/* Course Selector */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <FormControl size="small" sx={{ minWidth: 300 }}>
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
        {!studentsLoading && selectedCourse && allStudents.length > 0 && (
          <DataTable
            columns={columns}
            data={allStudents}
            title={`Students (${allStudents.length})`}
            searchable
            searchFields={['student_id', 'first_name', 'last_name', 'email', 'name']}
          />
        )}

        {/* No students */}
        {!studentsLoading && selectedCourse && allStudents.length === 0 && !error && (
          <Alert severity="info">No students found for the selected course.</Alert>
        )}

        {/* No course selected */}
        {!selectedCourse && !coursesLoading && (
          <Alert severity="info">Please select a course to view enrolled students.</Alert>
        )}
      </Box>
    </Layout>
  );
};

export default ViewStudentsPage;
