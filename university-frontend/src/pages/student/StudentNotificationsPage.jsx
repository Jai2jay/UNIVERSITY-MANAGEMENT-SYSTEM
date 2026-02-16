import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Typography,
  CircularProgress,
  Alert,
  Card,
  CardContent,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Avatar,
  Chip,
  Badge,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  IconButton,
  Tooltip,
  Divider,
  Button,
} from '@mui/material';
import {
  Notifications as NotificationsIcon,
  MarkEmailRead as MarkReadIcon,
  Info as InfoIcon,
  Warning as WarningIcon,
  Error as ErrorIcon,
  CheckCircle as SuccessIcon,
  DoneAll as DoneAllIcon,
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import Layout from '../../components/common/Layout';
import { useAuth } from '../../context/AuthContext';
import studentService from '../../api/studentService';
import notificationService from '../../api/notificationService';

const getPriorityColor = (priority) => {
  switch (priority?.toLowerCase()) {
    case 'high':
    case 'urgent':
      return 'error';
    case 'medium':
      return 'warning';
    case 'low':
      return 'success';
    default:
      return 'default';
  }
};

const getTypeIcon = (type) => {
  switch (type?.toLowerCase()) {
    case 'warning':
      return <WarningIcon />;
    case 'error':
    case 'alert':
      return <ErrorIcon />;
    case 'success':
      return <SuccessIcon />;
    default:
      return <InfoIcon />;
  }
};

const getTypeColor = (type) => {
  switch (type?.toLowerCase()) {
    case 'warning':
      return '#ed6c02';
    case 'error':
    case 'alert':
      return '#d32f2f';
    case 'success':
      return '#2e7d32';
    case 'attendance':
      return '#0288d1';
    case 'exam':
      return '#9c27b0';
    case 'timetable':
      return '#1976d2';
    default:
      return '#757575';
  }
};

const StudentNotificationsPage = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [typeFilter, setTypeFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await studentService.getStudentNotifications(user.profile_id);
        setNotifications(
          Array.isArray(data) ? data : data?.results || data?.notifications || []
        );
      } catch (err) {
        const message = err.response?.data?.message || 'Failed to load notifications';
        setError(message);
        toast.error(message);
      } finally {
        setLoading(false);
      }
    };

    if (user?.id) {
      fetchNotifications();
    }
  }, [user?.id]);

  const handleMarkAsRead = async (notificationId) => {
    try {
      await notificationService.markAsRead(notificationId);
      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, is_read: true } : n))
      );
      toast.success('Notification marked as read');
    } catch (err) {
      toast.error('Failed to mark notification as read');
    }
  };

  const handleMarkAllAsRead = async () => {
    const unread = notifications.filter((n) => !n.is_read);
    try {
      await Promise.all(unread.map((n) => notificationService.markAsRead(n.id)));
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      toast.success('All notifications marked as read');
    } catch (err) {
      toast.error('Failed to mark all notifications as read');
    }
  };

  // Get filter options
  const notificationTypes = useMemo(() => {
    const types = new Set(notifications.map((n) => n.type || n.notification_type).filter(Boolean));
    return Array.from(types);
  }, [notifications]);

  const priorities = useMemo(() => {
    const p = new Set(notifications.map((n) => n.priority).filter(Boolean));
    return Array.from(p);
  }, [notifications]);

  // Filter notifications
  const filteredNotifications = useMemo(() => {
    return notifications.filter((n) => {
      const matchesType =
        !typeFilter || (n.type || n.notification_type) === typeFilter;
      const matchesPriority = !priorityFilter || n.priority === priorityFilter;
      return matchesType && matchesPriority;
    });
  }, [notifications, typeFilter, priorityFilter]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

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
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
          <Box display="flex" alignItems="center" gap={2}>
            <Typography variant="h4" fontWeight="bold">
              Notifications
            </Typography>
            {unreadCount > 0 && (
              <Badge badgeContent={unreadCount} color="error">
                <NotificationsIcon />
              </Badge>
            )}
          </Box>
          {unreadCount > 0 && (
            <Button
              variant="outlined"
              size="small"
              startIcon={<DoneAllIcon />}
              onClick={handleMarkAllAsRead}
            >
              Mark All as Read
            </Button>
          )}
        </Box>

        {/* Filters */}
        <Card sx={{ mb: 3 }}>
          <CardContent sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
            <FormControl size="small" sx={{ minWidth: 180 }}>
              <InputLabel>Filter by Type</InputLabel>
              <Select
                value={typeFilter}
                label="Filter by Type"
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <MenuItem value="">All Types</MenuItem>
                {notificationTypes.map((type) => (
                  <MenuItem key={type} value={type}>
                    {type}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 180 }}>
              <InputLabel>Filter by Priority</InputLabel>
              <Select
                value={priorityFilter}
                label="Filter by Priority"
                onChange={(e) => setPriorityFilter(e.target.value)}
              >
                <MenuItem value="">All Priorities</MenuItem>
                {priorities.map((priority) => (
                  <MenuItem key={priority} value={priority}>
                    {priority}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </CardContent>
        </Card>

        {/* Notifications List */}
        {filteredNotifications.length === 0 ? (
          <Alert severity="info">No notifications found.</Alert>
        ) : (
          <Card>
            <List disablePadding>
              {filteredNotifications.map((notification, index) => (
                <React.Fragment key={notification.id}>
                  <ListItem
                    sx={{
                      bgcolor: notification.is_read ? 'transparent' : 'action.hover',
                      py: 2,
                    }}
                    secondaryAction={
                      !notification.is_read && (
                        <Tooltip title="Mark as read">
                          <IconButton
                            edge="end"
                            onClick={() => handleMarkAsRead(notification.id)}
                            color="primary"
                          >
                            <MarkReadIcon />
                          </IconButton>
                        </Tooltip>
                      )
                    }
                  >
                    <ListItemAvatar>
                      <Avatar
                        sx={{
                          bgcolor: getTypeColor(notification.type || notification.notification_type),
                        }}
                      >
                        {getTypeIcon(notification.type || notification.notification_type)}
                      </Avatar>
                    </ListItemAvatar>
                    <ListItemText
                      primary={
                        <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
                          <Typography
                            variant="subtitle1"
                            fontWeight={notification.is_read ? 'normal' : 'bold'}
                          >
                            {notification.title}
                          </Typography>
                          {notification.priority && (
                            <Chip
                              label={notification.priority}
                              size="small"
                              color={getPriorityColor(notification.priority)}
                            />
                          )}
                          {(notification.type || notification.notification_type) && (
                            <Chip
                              label={notification.type || notification.notification_type}
                              size="small"
                              variant="outlined"
                            />
                          )}
                        </Box>
                      }
                      secondary={
                        <Box>
                          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                            {notification.message || notification.content}
                          </Typography>
                          <Typography variant="caption" color="text.disabled" sx={{ mt: 0.5, display: 'block' }}>
                            {notification.created_at
                              ? new Date(notification.created_at).toLocaleString()
                              : ''}
                          </Typography>
                        </Box>
                      }
                    />
                  </ListItem>
                  {index < filteredNotifications.length - 1 && <Divider />}
                </React.Fragment>
              ))}
            </List>
          </Card>
        )}
      </Box>
    </Layout>
  );
};

export default StudentNotificationsPage;
