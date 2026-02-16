import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  CircularProgress,
  Alert,
  Avatar,
  Chip,
} from '@mui/material';
import {
  School as SchoolIcon,
  EventNote as EventNoteIcon,
  CheckCircle as CheckCircleIcon,
  Assignment as AssignmentIcon,
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import Layout from '../../components/common/Layout';
import TodayClassCard from '../../components/dashboard/TodayClassCard';
import NotificationsCard from '../../components/dashboard/NotificationsCard';
import AttendanceSummaryCard from '../../components/dashboard/AttendanceSummaryCard';
import UpcomingExamsCard from '../../components/dashboard/UpcomingExamsCard';
import { useAuth } from '../../context/AuthContext';
import dashboardService from '../../api/dashboardService';

const StatCard = ({ title, value, icon, color }) => (
  <Card sx={{ height: '100%' }}>
    <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
      <Avatar sx={{ bgcolor: color, width: 56, height: 56 }}>{icon}</Avatar>
      <Box>
        <Typography variant="h4" fontWeight="bold">
          {value}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {title}
        </Typography>
      </Box>
    </CardContent>
  </Card>
);

const StudentDashboardPage = () => {
  const { user } = useAuth();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await dashboardService.getStudentDashboard(user.profile_id);
        setDashboardData(data);
      } catch (err) {
        const message = err.response?.data?.message || 'Failed to load dashboard data';
        setError(message);
        toast.error(message);
      } finally {
        setLoading(false);
      }
    };

    if (user?.id) {
      fetchDashboard();
    }
  }, [user?.id]);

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

  const {
    student = {},
    today_classes = [],
    overall_attendance = 0,
    enrolled_courses = 0,
    upcoming_exams = [],
    notifications = [],
    attendance_summary = [],
  } = dashboardData || {};

  return (
    <Layout>
      <Box sx={{ mb: 4 }}>
        {/* Welcome Banner */}
        <Card
          sx={{
            mb: 3,
            background: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 100%)',
            color: 'white',
          }}
        >
          <CardContent sx={{ py: 3 }}>
            <Typography variant="h4" fontWeight="bold" gutterBottom>
              Welcome back, {student.first_name || user.first_name || 'Student'}!
            </Typography>
            <Box display="flex" gap={2} flexWrap="wrap" mt={1}>
              <Chip
                label={`ID: ${student.student_id || user.student_id || 'N/A'}`}
                sx={{ color: 'white', borderColor: 'rgba(255,255,255,0.5)' }}
                variant="outlined"
              />
              <Chip
                label={student.department_name || 'Department'}
                sx={{ color: 'white', borderColor: 'rgba(255,255,255,0.5)' }}
                variant="outlined"
              />
              <Chip
                label={`Year ${student.year || ''}`}
                sx={{ color: 'white', borderColor: 'rgba(255,255,255,0.5)' }}
                variant="outlined"
              />
            </Box>
          </CardContent>
        </Card>

        {/* Stat Cards */}
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              title="Today's Classes"
              value={today_classes.length}
              icon={<EventNoteIcon />}
              color="#1976d2"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              title="Overall Attendance"
              value={`${Math.round(overall_attendance)}%`}
              icon={<CheckCircleIcon />}
              color={overall_attendance >= 75 ? '#2e7d32' : '#ed6c02'}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              title="Enrolled Courses"
              value={enrolled_courses}
              icon={<SchoolIcon />}
              color="#9c27b0"
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              title="Upcoming Exams"
              value={upcoming_exams.length}
              icon={<AssignmentIcon />}
              color="#d32f2f"
            />
          </Grid>
        </Grid>

        {/* Dashboard Widgets Grid */}
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <TodayClassCard classes={today_classes} />
          </Grid>
          <Grid item xs={12} md={6}>
            <NotificationsCard notifications={notifications} />
          </Grid>
          <Grid item xs={12} md={6}>
            <AttendanceSummaryCard summary={attendance_summary} />
          </Grid>
          <Grid item xs={12} md={6}>
            <UpcomingExamsCard exams={upcoming_exams} />
          </Grid>
        </Grid>
      </Box>
    </Layout>
  );
};

export default StudentDashboardPage;
