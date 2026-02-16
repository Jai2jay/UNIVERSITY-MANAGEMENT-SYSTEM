import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  CircularProgress,
  Alert,
  ToggleButton,
  ToggleButtonGroup,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Card,
  CardContent,
} from '@mui/material';
import {
  ViewWeek as ViewWeekIcon,
  Today as TodayIcon,
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import Layout from '../../components/common/Layout';
import WeeklyView from '../../components/timetable/WeeklyView';
import DailyView from '../../components/timetable/DailyView';
import { useAuth } from '../../context/AuthContext';
import facultyService from '../../api/facultyService';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const FacultyTimetablePage = () => {
  const { user } = useAuth();
  const [timetableData, setTimetableData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [viewMode, setViewMode] = useState('weekly');
  const [selectedDay, setSelectedDay] = useState(
    DAYS[new Date().getDay() === 0 ? 0 : new Date().getDay() - 1] || 'Monday'
  );

  useEffect(() => {
    const fetchTimetable = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await facultyService.getFacultyTimetable(user.profile_id);
        setTimetableData(data);
      } catch (err) {
        const message = err.response?.data?.message || 'Failed to load timetable';
        setError(message);
        toast.error(message);
      } finally {
        setLoading(false);
      }
    };

    if (user?.id) {
      fetchTimetable();
    }
  }, [user?.id]);

  const handleViewChange = (event, newView) => {
    if (newView !== null) {
      setViewMode(newView);
    }
  };

  const slots = timetableData?.timetable_slots || timetableData?.slots || [];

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
          My Timetable
        </Typography>

        {/* Controls */}
        <Card sx={{ mb: 3 }}>
          <CardContent
            sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}
          >
            <ToggleButtonGroup
              value={viewMode}
              exclusive
              onChange={handleViewChange}
              size="small"
            >
              <ToggleButton value="weekly">
                <ViewWeekIcon sx={{ mr: 1 }} />
                Weekly
              </ToggleButton>
              <ToggleButton value="daily">
                <TodayIcon sx={{ mr: 1 }} />
                Daily
              </ToggleButton>
            </ToggleButtonGroup>

            {viewMode === 'daily' && (
              <FormControl size="small" sx={{ minWidth: 180 }}>
                <InputLabel>Day</InputLabel>
                <Select
                  value={selectedDay}
                  label="Day"
                  onChange={(e) => setSelectedDay(e.target.value)}
                >
                  {DAYS.map((day) => (
                    <MenuItem key={day} value={day}>
                      {day}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}
          </CardContent>
        </Card>

        {/* Timetable View */}
        {slots.length === 0 ? (
          <Alert severity="info">No timetable data available.</Alert>
        ) : viewMode === 'weekly' ? (
          <WeeklyView timetable={slots} />
        ) : (
          <DailyView timetable={slots} day={selectedDay} />
        )}
      </Box>
    </Layout>
  );
};

export default FacultyTimetablePage;
