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
import studentService from '../../api/studentService';

const StudentTimetablePage = () => {
  const { user } = useAuth();
  const [timetableData, setTimetableData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [viewMode, setViewMode] = useState('weekly');
  const [semester, setSemester] = useState('');

  useEffect(() => {
    const fetchTimetable = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await studentService.getStudentTimetable(user.profile_id);
        setTimetableData(data);

        // Set default semester if available
        if (data?.semesters?.length > 0 && !semester) {
          setSemester(data.semesters[0]);
        }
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
  }, [user?.id, semester]);

  const handleViewChange = (event, newView) => {
    if (newView !== null) {
      setViewMode(newView);
    }
  };

  const filteredSlots = (() => {
    const slots = timetableData?.timetable_slots || timetableData?.slots || [];
    if (!semester) return slots;
    return slots.filter((slot) => slot.semester === semester);
  })();

  const semesters = timetableData?.semesters || [];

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

            {semesters.length > 0 && (
              <FormControl size="small" sx={{ minWidth: 180 }}>
                <InputLabel>Semester</InputLabel>
                <Select
                  value={semester}
                  label="Semester"
                  onChange={(e) => setSemester(e.target.value)}
                >
                  <MenuItem value="">All Semesters</MenuItem>
                  {semesters.map((sem) => (
                    <MenuItem key={sem} value={sem}>
                      {sem}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}
          </CardContent>
        </Card>

        {/* Timetable View */}
        {filteredSlots.length === 0 ? (
          <Alert severity="info">No timetable data available for the selected filters.</Alert>
        ) : viewMode === 'weekly' ? (
          <WeeklyView slots={filteredSlots} />
        ) : (
          <DailyView slots={filteredSlots} />
        )}
      </Box>
    </Layout>
  );
};

export default StudentTimetablePage;
