import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Divider,
  Box,
  Typography,
} from '@mui/material';
import {
  Dashboard,
  Person,
  Schedule,
  CheckCircle,
  MenuBook,
  Event,
  Notifications,
  People,
  Business,
  School,
  MeetingRoom,
  CalendarMonth,
  Assessment,
  Assignment,
  EventNote,
  CloudUpload,
} from '@mui/icons-material';

const DRAWER_WIDTH = 260;

const menuItems = {
  student: [
    { text: 'Dashboard', icon: <Dashboard />, path: '/student/dashboard' },
    { text: 'Profile', icon: <Person />, path: '/student/profile' },
    { text: 'Timetable', icon: <Schedule />, path: '/student/timetable' },
    { text: 'Attendance', icon: <CheckCircle />, path: '/student/attendance' },
    { text: 'Courses', icon: <MenuBook />, path: '/student/courses' },
    { text: 'Exams', icon: <Event />, path: '/student/exams' },
    { text: 'Notifications', icon: <Notifications />, path: '/student/notifications' },
  ],
  faculty: [
    { text: 'Dashboard', icon: <Dashboard />, path: '/faculty/dashboard' },
    { text: 'Profile', icon: <Person />, path: '/faculty/profile' },
    { text: 'Timetable', icon: <Schedule />, path: '/faculty/timetable' },
    { text: 'Courses', icon: <MenuBook />, path: '/faculty/courses' },
    { text: 'Mark Attendance', icon: <CheckCircle />, path: '/faculty/mark-attendance' },
    { text: 'Students', icon: <People />, path: '/faculty/students' },
    { text: 'Exams', icon: <Event />, path: '/faculty/exams' },
  ],
  admin: [
    { text: 'Dashboard', icon: <Dashboard />, path: '/admin/dashboard' },
    { text: 'Students', icon: <School />, path: '/admin/students' },
    { text: 'Faculty', icon: <People />, path: '/admin/faculty' },
    { text: 'Departments', icon: <Business />, path: '/admin/departments' },
    { text: 'Courses', icon: <MenuBook />, path: '/admin/courses' },
    { text: 'Course Allocation', icon: <Assignment />, path: '/admin/course-allocation' },
    { text: 'Rooms', icon: <MeetingRoom />, path: '/admin/rooms' },
    { text: 'Timetable', icon: <CalendarMonth />, path: '/admin/timetable' },
    { text: 'Exam Scheduling', icon: <EventNote />, path: '/admin/exam-scheduling' },
    { text: 'Analytics', icon: <Assessment />, path: '/admin/analytics' },
    { text: 'Bulk Upload', icon: <CloudUpload />, path: '/admin/bulk-upload' },
  ],
};

const Sidebar = ({ open, onClose, variant = 'permanent' }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { userType } = useAuth();

  const items = menuItems[userType] || [];

  const handleClick = (path) => {
    navigate(path);
    if (variant === 'temporary') onClose?.();
  };

  const drawerContent = (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Toolbar />
      <Divider />
      <List sx={{ flex: 1, pt: 1 }}>
        {items.map((item) => (
          <ListItem key={item.text} disablePadding>
            <ListItemButton
              selected={location.pathname === item.path}
              onClick={() => handleClick(item.path)}
              sx={{
                mx: 1,
                borderRadius: 2,
                mb: 0.5,
                '&.Mui-selected': {
                  bgcolor: 'primary.main',
                  color: 'white',
                  '& .MuiListItemIcon-root': { color: 'white' },
                  '&:hover': { bgcolor: 'primary.dark' },
                },
              }}
            >
              <ListItemIcon sx={{ minWidth: 40 }}>{item.icon}</ListItemIcon>
              <ListItemText primary={item.text} />
            </ListItemButton>
          </ListItem>
        ))}
      </List>
      <Divider />
      <Box sx={{ p: 2, textAlign: 'center' }}>
        <Typography variant="caption" color="text.secondary">
          University Management System
        </Typography>
      </Box>
    </Box>
  );

  return (
    <Drawer
      variant={variant}
      open={variant === 'temporary' ? open : true}
      onClose={onClose}
      sx={{
        width: DRAWER_WIDTH,
        flexShrink: 0,
        '& .MuiDrawer-paper': { width: DRAWER_WIDTH, boxSizing: 'border-box' },
      }}
    >
      {drawerContent}
    </Drawer>
  );
};

export default Sidebar;
