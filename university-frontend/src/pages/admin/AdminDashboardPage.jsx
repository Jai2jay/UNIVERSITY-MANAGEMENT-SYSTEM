import React, { useState, useEffect } from 'react';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  CircularProgress,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Divider,
  Chip,
  LinearProgress,
} from '@mui/material';
import {
  People,
  School,
  Business,
  MenuBook,
  MeetingRoom,
  Notifications,
  TrendingUp,
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import Layout from '../../components/common/Layout';
import { useAuth } from '../../context/AuthContext';
import dashboardService from '../../api/dashboardService';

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

const AdminDashboardPage = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await dashboardService.getAdminDashboard();
      setData(response);
    } catch (err) {
      setError('Failed to load dashboard data.');
      toast.error('Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Layout>
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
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

  const stats = data?.stats || {};
  const departmentStats = data?.department_stats || [];
  const attendanceOverview = data?.attendance_overview || {};
  const recentNotifications = data?.recent_notifications || [];

  return (
    <Layout>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" fontWeight={700} gutterBottom>
          Admin Dashboard
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Welcome back, {user?.first_name || 'Admin'}. Here's an overview of the university.
        </Typography>
      </Box>

      {/* Stat Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={4} lg={2.4}>
          <StatCard title="Total Students" value={stats.total_students} icon={<People />} color="primary" />
        </Grid>
        <Grid item xs={12} sm={6} md={4} lg={2.4}>
          <StatCard title="Total Faculty" value={stats.total_faculty} icon={<School />} color="success" />
        </Grid>
        <Grid item xs={12} sm={6} md={4} lg={2.4}>
          <StatCard title="Total Departments" value={stats.total_departments} icon={<Business />} color="warning" />
        </Grid>
        <Grid item xs={12} sm={6} md={4} lg={2.4}>
          <StatCard title="Total Courses" value={stats.total_courses} icon={<MenuBook />} color="info" />
        </Grid>
        <Grid item xs={12} sm={6} md={4} lg={2.4}>
          <StatCard title="Total Rooms" value={stats.total_rooms} icon={<MeetingRoom />} color="secondary" />
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        {/* Department Stats Table */}
        <Grid item xs={12} lg={8}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Department Statistics
            </Typography>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 'bold' }}>Department</TableCell>
                    <TableCell align="center" sx={{ fontWeight: 'bold' }}>Students</TableCell>
                    <TableCell align="center" sx={{ fontWeight: 'bold' }}>Faculty</TableCell>
                    <TableCell align="center" sx={{ fontWeight: 'bold' }}>Courses</TableCell>
                    <TableCell align="center" sx={{ fontWeight: 'bold' }}>Avg Attendance</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {departmentStats.length > 0 ? (
                    departmentStats.map((dept, idx) => (
                      <TableRow key={idx} hover>
                        <TableCell>{dept.department_name || dept.name}</TableCell>
                        <TableCell align="center">{dept.total_students ?? 0}</TableCell>
                        <TableCell align="center">{dept.total_faculty ?? 0}</TableCell>
                        <TableCell align="center">{dept.total_courses ?? 0}</TableCell>
                        <TableCell align="center">
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, justifyContent: 'center' }}>
                            <LinearProgress
                              variant="determinate"
                              value={dept.avg_attendance ?? 0}
                              sx={{ width: 60, height: 6, borderRadius: 3 }}
                              color={
                                (dept.avg_attendance ?? 0) >= 75
                                  ? 'success'
                                  : (dept.avg_attendance ?? 0) >= 50
                                  ? 'warning'
                                  : 'error'
                              }
                            />
                            <Typography variant="caption">
                              {(dept.avg_attendance ?? 0).toFixed(1)}%
                            </Typography>
                          </Box>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={5} align="center">
                        No department data available.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Grid>

        {/* Attendance Overview */}
        <Grid item xs={12} lg={4}>
          <Paper sx={{ p: 2, mb: 3 }}>
            <Typography variant="h6" gutterBottom>
              <TrendingUp sx={{ mr: 1, verticalAlign: 'middle' }} />
              Attendance Overview
            </Typography>
            <Box sx={{ mt: 2 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2">Today's Attendance</Typography>
                <Typography variant="body2" fontWeight={600}>
                  {attendanceOverview.today_percentage ?? '—'}%
                </Typography>
              </Box>
              <LinearProgress
                variant="determinate"
                value={attendanceOverview.today_percentage ?? 0}
                sx={{ height: 8, borderRadius: 4, mb: 2 }}
              />
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2">This Week</Typography>
                <Typography variant="body2" fontWeight={600}>
                  {attendanceOverview.week_percentage ?? '—'}%
                </Typography>
              </Box>
              <LinearProgress
                variant="determinate"
                value={attendanceOverview.week_percentage ?? 0}
                color="success"
                sx={{ height: 8, borderRadius: 4, mb: 2 }}
              />
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2">This Month</Typography>
                <Typography variant="body2" fontWeight={600}>
                  {attendanceOverview.month_percentage ?? '—'}%
                </Typography>
              </Box>
              <LinearProgress
                variant="determinate"
                value={attendanceOverview.month_percentage ?? 0}
                color="warning"
                sx={{ height: 8, borderRadius: 4 }}
              />
              <Divider sx={{ my: 2 }} />
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="body2" color="text.secondary">
                  Total Classes Today
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  {attendanceOverview.total_classes_today ?? '—'}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1 }}>
                <Typography variant="body2" color="text.secondary">
                  Classes Completed
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  {attendanceOverview.classes_completed ?? '—'}
                </Typography>
              </Box>
            </Box>
          </Paper>

          {/* Recent Notifications */}
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              <Notifications sx={{ mr: 1, verticalAlign: 'middle' }} />
              Recent Notifications
            </Typography>
            <List dense disablePadding>
              {recentNotifications.length > 0 ? (
                recentNotifications.slice(0, 8).map((notif, idx) => (
                  <React.Fragment key={notif.id || idx}>
                    <ListItem sx={{ px: 0 }}>
                      <ListItemIcon sx={{ minWidth: 36 }}>
                        <Notifications fontSize="small" color="action" />
                      </ListItemIcon>
                      <ListItemText
                        primary={notif.title || notif.message}
                        secondary={notif.created_at ? new Date(notif.created_at).toLocaleDateString() : ''}
                        primaryTypographyProps={{ variant: 'body2', noWrap: true }}
                        secondaryTypographyProps={{ variant: 'caption' }}
                      />
                      {notif.notification_type && (
                        <Chip
                          label={notif.notification_type}
                          size="small"
                          variant="outlined"
                          sx={{ ml: 1 }}
                        />
                      )}
                    </ListItem>
                    {idx < recentNotifications.length - 1 && <Divider />}
                  </React.Fragment>
                ))
              ) : (
                <Typography variant="body2" color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>
                  No recent notifications.
                </Typography>
              )}
            </List>
          </Paper>
        </Grid>
      </Grid>
    </Layout>
  );
};

export default AdminDashboardPage;
