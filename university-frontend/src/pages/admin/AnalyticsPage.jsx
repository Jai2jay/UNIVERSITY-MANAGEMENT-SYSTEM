import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Typography,
  CircularProgress,
  Alert,
  TextField,
  Grid,
  MenuItem,
  Paper,
  Card,
  CardContent,
  Divider,
} from '@mui/material';
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { TrendingUp, School, People, Assessment } from '@mui/icons-material';
import { toast } from 'react-toastify';
import Layout from '../../components/common/Layout';
import dashboardService from '../../api/dashboardService';

const CURRENT_YEAR = new Date().getFullYear();
const ACADEMIC_YEARS = Array.from({ length: 5 }, (_, i) => {
  const y = CURRENT_YEAR - 2 + i;
  return `${y}-${y + 1}`;
});
const SEMESTER_OPTIONS = ['Fall', 'Spring'];
const PIE_COLORS = ['#1976d2', '#2e7d32', '#ed6c02', '#9c27b0', '#0288d1', '#d32f2f'];

const StatCard = ({ title, value, icon, color }) => (
  <Card sx={{ height: '100%' }}>
    <CardContent>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Box>
          <Typography color="text.secondary" variant="body2" gutterBottom>
            {title}
          </Typography>
          <Typography variant="h4" fontWeight={700}>
            {value ?? '—'}
          </Typography>
        </Box>
        <Box
          sx={{
            bgcolor: `${color}.light`,
            borderRadius: '50%',
            p: 1.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {React.cloneElement(icon, { sx: { fontSize: 32, color: `${color}.main` } })}
        </Box>
      </Box>
    </CardContent>
  </Card>
);

const AnalyticsPage = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    academic_year: ACADEMIC_YEARS[2] || '',
    semester: 'Fall',
  });

  const [attendanceData, setAttendanceData] = useState([]);
  const [courseData, setCourseData] = useState([]);
  const [departmentData, setDepartmentData] = useState([]);
  const [summary, setSummary] = useState({});

  const fetchAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const params = {};
      if (filters.academic_year) params.academic_year = filters.academic_year;
      if (filters.semester) params.semester = filters.semester;

      const [attendanceRes, courseRes, deptRes] = await Promise.all([
        dashboardService.getAttendanceAnalytics(params).catch(() => ({})),
        dashboardService.getCourseAnalytics(params).catch(() => ({})),
        dashboardService.getDepartmentAnalytics(params).catch(() => ({})),
      ]);

      // Parse the backend response (wrapped in { success, data: {...} })
      const attPayload = attendanceRes?.data || attendanceRes || {};
      const crsPayload = courseRes?.data || courseRes || {};
      const dptPayload = deptRes?.data || deptRes || {};

      // Attendance: backend returns { by_status: {Present, Absent, Late, Excused}, attendance_rate }
      // Convert by_status dict to array for charts
      const byStatus = attPayload.by_status || {};
      const attData = Object.entries(byStatus).map(([name, value]) => ({
        name,
        attendance: value,
      }));
      setAttendanceData(attData);

      // Course type distribution: backend returns { by_type: {Theory, Lab, Project} }
      // Convert dict to array for pie chart
      const byType = crsPayload.by_type || {};
      const crsData = Object.entries(byType).map(([name, count]) => ({
        name,
        count,
      }));
      setCourseData(crsData);

      // Department data: backend returns { departments: [{department_name, students, faculty, courses}] }
      const dptData = dptPayload.departments || [];
      setDepartmentData(Array.isArray(dptData) ? dptData : []);

      // Summary stats
      setSummary({
        avg_attendance: attPayload.attendance_rate ?? '—',
        total_courses: crsPayload.total_courses ?? '—',
        total_students: dptData.reduce?.((sum, d) => sum + (d.students || 0), 0) || '—',
        total_departments: Array.isArray(dptData) ? dptData.length : '—',
      });
    } catch (err) {
      setError('Failed to load analytics data.');
      toast.error('Failed to load analytics.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  // Prepare attendance trend data
  const attendanceTrendData = attendanceData.length > 0
    ? attendanceData.map((d) => ({
      name: d.name,
      attendance: d.attendance ?? 0,
    }))
    : [];

  // Prepare pie chart data
  const pieChartData = courseData.length > 0
    ? courseData.map((d) => ({
      name: d.name,
      value: d.count || 0,
    }))
    : [];

  // Prepare bar chart data for departments
  const barChartData = departmentData.length > 0
    ? departmentData.map((d) => ({
      name: d.department_name || d.name || '',
      students: d.students ?? 0,
      faculty: d.faculty ?? 0,
      courses: d.courses ?? 0,
    }))
    : [];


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
        <Box>
          <Typography variant="h4" fontWeight={700} gutterBottom>
            Analytics
          </Typography>
          <Typography variant="body1" color="text.secondary">
            University performance insights and statistics.
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <TextField
            select
            label="Academic Year"
            name="academic_year"
            value={filters.academic_year}
            onChange={handleFilterChange}
            size="small"
            sx={{ minWidth: 150 }}
          >
            {ACADEMIC_YEARS.map((y) => (
              <MenuItem key={y} value={y}>{y}</MenuItem>
            ))}
          </TextField>
          <TextField
            select
            label="Semester"
            name="semester"
            value={filters.semester}
            onChange={handleFilterChange}
            size="small"
            sx={{ minWidth: 120 }}
          >
            {SEMESTER_OPTIONS.map((s) => (
              <MenuItem key={s} value={s}>{s}</MenuItem>
            ))}
          </TextField>
        </Box>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* Summary Stats */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Avg Attendance"
            value={typeof summary.avg_attendance === 'number' ? `${summary.avg_attendance.toFixed(1)}%` : summary.avg_attendance}
            icon={<TrendingUp />}
            color="primary"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard title="Total Courses" value={summary.total_courses} icon={<School />} color="success" />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard title="Total Students" value={summary.total_students} icon={<People />} color="warning" />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard title="Departments" value={summary.total_departments} icon={<Assessment />} color="info" />
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        {/* Department-wise Attendance Bar Chart */}
        <Grid item xs={12} lg={8}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Department Overview
            </Typography>
            <Divider sx={{ mb: 2 }} />
            {barChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={350}>
                <BarChart data={barChartData} margin={{ top: 5, right: 30, left: 20, bottom: 60 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="name"
                    angle={-45}
                    textAnchor="end"
                    height={80}
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis />
                  <RechartsTooltip />
                  <Legend />
                  <Bar dataKey="students" fill="#1976d2" name="Students" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="faculty" fill="#2e7d32" name="Faculty" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="courses" fill="#ed6c02" name="Courses" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 6 }}>
                No attendance data available for the selected period.
              </Typography>
            )}
          </Paper>
        </Grid>

        {/* Course Type Distribution Pie Chart */}
        <Grid item xs={12} lg={4}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Course Type Distribution
            </Typography>
            <Divider sx={{ mb: 2 }} />
            {pieChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={350}>
                <PieChart>
                  <Pie
                    data={pieChartData}
                    cx="50%"
                    cy="50%"
                    labelLine
                    label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {pieChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <RechartsTooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 6 }}>
                No course data available.
              </Typography>
            )}
          </Paper>
        </Grid>

        {/* Attendance Trends Line Chart */}
        <Grid item xs={12}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Attendance Breakdown
            </Typography>
            <Divider sx={{ mb: 2 }} />
            {attendanceTrendData.length > 0 ? (
              <ResponsiveContainer width="100%" height={350}>
                <LineChart data={attendanceTrendData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} />
                  <RechartsTooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="attendance"
                    stroke="#2e7d32"
                    name="Attendance %"
                    strokeWidth={2}
                    dot={{ r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 6 }}>
                No trend data available for the selected period.
              </Typography>
            )}
          </Paper>
        </Grid>
      </Grid>
    </Layout>
  );
};

export default AnalyticsPage;
