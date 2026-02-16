import React, { useState, useEffect, useCallback } from 'react';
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
  Grid,
} from '@mui/material';
import { toast } from 'react-toastify';
import Layout from '../../components/common/Layout';
import AttendanceStats from '../../components/attendance/AttendanceStats';
import AttendanceChart from '../../components/attendance/AttendanceChart';
import AttendanceTable from '../../components/attendance/AttendanceTable';
import { useAuth } from '../../context/AuthContext';
import studentService from '../../api/studentService';

const StudentAttendancePage = () => {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedCourse, setSelectedCourse] = useState('');

  // Fetch attendance summary
  useEffect(() => {
    const fetchSummary = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await studentService.getStudentAttendanceSummary(user.profile_id);
        setSummary(data);
      } catch (err) {
        const message = err.response?.data?.message || 'Failed to load attendance summary';
        setError(message);
        toast.error(message);
      } finally {
        setLoading(false);
      }
    };

    if (user?.id) {
      fetchSummary();
    }
  }, [user?.id]);

  // Fetch detailed records
  const fetchRecords = useCallback(async () => {
    try {
      setRecordsLoading(true);
      const params = {};
      if (selectedCourse) {
        params.course_id = selectedCourse;
      }
      const data = await studentService.getStudentAttendance(user.profile_id, params);
      setRecords(Array.isArray(data) ? data : data?.results || []);
    } catch (err) {
      toast.error('Failed to load attendance records');
    } finally {
      setRecordsLoading(false);
    }
  }, [user?.id, selectedCourse]);

  useEffect(() => {
    if (user?.id) {
      fetchRecords();
    }
  }, [user?.id, selectedCourse, fetchRecords]);

  const courses = summary?.courses || summary?.course_wise || [];

  if (loading) {
    return (
      <Layout>
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
          <CircularProgress />
        </Box>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <Alert severity="error" sx={{ mt: 2 }}>
          {error}
        </Alert>
      </Layout>
    );
  }

  return (
    <Layout>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" fontWeight="bold" gutterBottom>
          My Attendance
        </Typography>

        {/* Stats Overview */}
        <AttendanceStats summary={summary} />

        {/* Filter */}
        <Card sx={{ my: 3 }}>
          <CardContent>
            <FormControl size="small" sx={{ minWidth: 250 }}>
              <InputLabel>Filter by Course</InputLabel>
              <Select
                value={selectedCourse}
                label="Filter by Course"
                onChange={(e) => setSelectedCourse(e.target.value)}
              >
                <MenuItem value="">All Courses</MenuItem>
                {courses.map((course) => (
                  <MenuItem key={course.course_id || course.id} value={course.course_id || course.id}>
                    {course.course_code ? `${course.course_code} - ${course.course_name}` : course.course_name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </CardContent>
        </Card>

        {/* Chart & Table */}
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <AttendanceChart summary={summary} selectedCourse={selectedCourse} />
          </Grid>
          <Grid item xs={12} md={6}>
            <Card sx={{ height: '100%' }}>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Course-wise Attendance
                </Typography>
                {courses.length === 0 ? (
                  <Typography color="text.secondary">No course data available.</Typography>
                ) : (
                  courses.map((course) => (
                    <Box
                      key={course.course_id || course.id}
                      sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        py: 1,
                        borderBottom: '1px solid',
                        borderColor: 'divider',
                      }}
                    >
                      <Typography variant="body2">
                        {course.course_code ? `${course.course_code} - ` : ''}
                        {course.course_name}
                      </Typography>
                      <Typography
                        variant="body2"
                        fontWeight="bold"
                        color={
                          (course.attendance_percentage || course.percentage || 0) >= 75
                            ? 'success.main'
                            : 'error.main'
                        }
                      >
                        {Math.round(course.attendance_percentage || course.percentage || 0)}%
                      </Typography>
                    </Box>
                  ))
                )}
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12}>
            {recordsLoading ? (
              <Box display="flex" justifyContent="center" py={4}>
                <CircularProgress />
              </Box>
            ) : (
              <AttendanceTable records={records} />
            )}
          </Grid>
        </Grid>
      </Box>
    </Layout>
  );
};

export default StudentAttendancePage;
