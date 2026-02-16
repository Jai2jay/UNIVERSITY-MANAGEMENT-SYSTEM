import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Typography,
  Button,
  CircularProgress,
  Alert,
  TextField,
  Grid,
  MenuItem,
  Paper,
  Divider,
  FormControlLabel,
  Checkbox,
  IconButton,
  Chip,
  LinearProgress,
  Card,
  CardContent,
  Tooltip,
} from '@mui/material';
import { PlayArrow, Add, Delete, Refresh, Schedule, Visibility } from '@mui/icons-material';
import { toast } from 'react-toastify';
import Layout from '../../components/common/Layout';
import { useAuth } from '../../context/AuthContext';
import timetableService from '../../api/timetableService';
import WeeklyView from '../../components/timetable/WeeklyView';

const CURRENT_YEAR = new Date().getFullYear();
const ACADEMIC_YEARS = Array.from({ length: 5 }, (_, i) => {
  const y = CURRENT_YEAR - 2 + i;
  return `${y}-${y + 1}`;
});
const SEMESTER_OPTIONS = ['Fall', 'Spring', 'Summer'];
const ALL_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const DEFAULT_TIME_SLOTS = [
  { start_time: '09:00', end_time: '10:00' },
  { start_time: '10:00', end_time: '11:00' },
  { start_time: '11:15', end_time: '12:15' },
  { start_time: '12:15', end_time: '13:15' },
  { start_time: '14:00', end_time: '15:00' },
  { start_time: '15:00', end_time: '16:00' },
  { start_time: '16:15', end_time: '17:15' },
];

const TimetableGenerationPage = () => {
  useAuth();
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [generationStatus, setGenerationStatus] = useState(null);
  const [error] = useState(null);

  const [formData, setFormData] = useState({
    academic_year: ACADEMIC_YEARS[2] || '',
    semester: 'Spring',
  });
  const [workingDays, setWorkingDays] = useState(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']);
  const [timeSlots, setTimeSlots] = useState(DEFAULT_TIME_SLOTS);

  const [existingTimetables, setExistingTimetables] = useState([]);
  const [viewTimetable, setViewTimetable] = useState(null);
  const [timetableFilter, setTimetableFilter] = useState({ academic_year: '', semester: '' });
  const [fetchingTimetables, setFetchingTimetables] = useState(false);

  const fetchExistingTimetables = useCallback(async () => {
    try {
      setFetchingTimetables(true);
      const params = {};
      if (timetableFilter.academic_year) params.academic_year = timetableFilter.academic_year;
      if (timetableFilter.semester) params.semester = timetableFilter.semester;
      const response = await timetableService.getAllTimetables(params);
      setExistingTimetables(Array.isArray(response) ? response : response.results || []);
    } catch {
      // silent
    } finally {
      setFetchingTimetables(false);
    }
  }, [timetableFilter]);

  useEffect(() => {
    fetchExistingTimetables();
  }, [fetchExistingTimetables]);

  const handleDayToggle = (day) => {
    setWorkingDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleTimeSlotChange = (index, field, value) => {
    setTimeSlots((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const addTimeSlot = () => {
    setTimeSlots((prev) => [...prev, { start_time: '', end_time: '' }]);
  };

  const removeTimeSlot = (index) => {
    setTimeSlots((prev) => prev.filter((_, i) => i !== index));
  };

  const handleGenerate = async () => {
    if (workingDays.length === 0) {
      toast.warning('Please select at least one working day.');
      return;
    }
    if (timeSlots.length === 0 || timeSlots.some((s) => !s.start_time || !s.end_time)) {
      toast.warning('Please configure all time slots properly.');
      return;
    }

    try {
      setGenerating(true);
      setGenerationStatus({ step: 'Generating timetable...', progress: 30 });
      const payload = {
        academic_year: formData.academic_year,
        semester: formData.semester,
        working_days: workingDays,
        time_slots: timeSlots,
      };
      const response = await timetableService.generateTimetable(payload);

      const slotsCreated = response?.data?.total_slots_created || 0;
      const coursesScheduled = response?.data?.courses_scheduled || 0;
      const conflicts = response?.data?.conflicts || [];

      if (slotsCreated > 0) {
        setGenerationStatus({
          step: `Timetable generated! ${slotsCreated} slots created for ${coursesScheduled} courses.${conflicts.length > 0 ? ` (${conflicts.length} conflicts)` : ''}`,
          progress: 100,
        });
        toast.success(`Timetable generated: ${slotsCreated} slots for ${coursesScheduled} courses.`);

        // Fetch the generated timetable entries to display in WeeklyView
        try {
          const ttResponse = await timetableService.getAllTimetables({
            academic_year: formData.academic_year,
            semester: formData.semester,
          });
          const entries = Array.isArray(ttResponse) ? ttResponse : ttResponse.results || [];
          setViewTimetable(entries);
        } catch {
          // Timetable was generated but couldn't fetch for display
        }
      } else {
        setGenerationStatus({
          step: response?.message || 'No slots could be created.',
          progress: 0,
          error: true,
        });
        toast.warning(response?.message || 'No timetable slots were created.');
      }

      fetchExistingTimetables();
    } catch (err) {
      setGenerationStatus({ step: 'Generation failed.', progress: 0, error: true });
      toast.error('Timetable generation failed.');
    } finally {
      setGenerating(false);
    }
  };

  const handleViewTimetable = async (timetableId) => {
    try {
      setLoading(true);
      const response = await timetableService.getTimetableById(timetableId);
      const entries = response?.entries || response?.timetable || (Array.isArray(response) ? response : []);
      setViewTimetable(entries);
    } catch {
      toast.error('Failed to load timetable.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" fontWeight={700} gutterBottom>
          Timetable Generation
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Configure and generate timetables for the university.
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Grid container spacing={3}>
        {/* Configuration Section */}
        <Grid item xs={12} lg={7}>
          <Paper sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" gutterBottom>
              <Schedule sx={{ mr: 1, verticalAlign: 'middle' }} />
              Generation Configuration
            </Typography>
            <Divider sx={{ mb: 2 }} />

            <Grid container spacing={2} sx={{ mb: 3 }}>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  select
                  label="Academic Year"
                  value={formData.academic_year}
                  onChange={(e) => setFormData((prev) => ({ ...prev, academic_year: e.target.value }))}
                  size="small"
                >
                  {ACADEMIC_YEARS.map((y) => (
                    <MenuItem key={y} value={y}>{y}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  select
                  label="Semester"
                  value={formData.semester}
                  onChange={(e) => setFormData((prev) => ({ ...prev, semester: e.target.value }))}
                  size="small"
                >
                  {SEMESTER_OPTIONS.map((s) => (
                    <MenuItem key={s} value={s}>{s}</MenuItem>
                  ))}
                </TextField>
              </Grid>
            </Grid>

            {/* Working Days */}
            <Typography variant="subtitle1" fontWeight={600} gutterBottom>
              Working Days
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 3 }}>
              {ALL_DAYS.map((day) => (
                <FormControlLabel
                  key={day}
                  control={
                    <Checkbox
                      checked={workingDays.includes(day)}
                      onChange={() => handleDayToggle(day)}
                      size="small"
                    />
                  }
                  label={day}
                />
              ))}
            </Box>

            {/* Time Slots */}
            <Typography variant="subtitle1" fontWeight={600} gutterBottom>
              Time Slots
            </Typography>
            {timeSlots.map((slot, index) => (
              <Grid container spacing={1} key={index} sx={{ mb: 1 }} alignItems="center">
                <Grid item xs={5}>
                  <TextField
                    fullWidth
                    label="Start Time"
                    type="time"
                    value={slot.start_time}
                    onChange={(e) => handleTimeSlotChange(index, 'start_time', e.target.value)}
                    InputLabelProps={{ shrink: true }}
                    size="small"
                  />
                </Grid>
                <Grid item xs={5}>
                  <TextField
                    fullWidth
                    label="End Time"
                    type="time"
                    value={slot.end_time}
                    onChange={(e) => handleTimeSlotChange(index, 'end_time', e.target.value)}
                    InputLabelProps={{ shrink: true }}
                    size="small"
                  />
                </Grid>
                <Grid item xs={2}>
                  <IconButton
                    color="error"
                    onClick={() => removeTimeSlot(index)}
                    disabled={timeSlots.length === 1}
                    size="small"
                  >
                    <Delete />
                  </IconButton>
                </Grid>
              </Grid>
            ))}
            <Button variant="text" startIcon={<Add />} onClick={addTimeSlot} size="small" sx={{ mt: 1 }}>
              Add Time Slot
            </Button>

            <Divider sx={{ my: 3 }} />

            <Button
              variant="contained"
              size="large"
              startIcon={generating ? <CircularProgress size={20} color="inherit" /> : <PlayArrow />}
              onClick={handleGenerate}
              disabled={generating}
              fullWidth
            >
              {generating ? 'Generating...' : 'Generate Timetable'}
            </Button>

            {/* Generation Status */}
            {generationStatus && (
              <Box sx={{ mt: 2 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="body2" color={generationStatus.error ? 'error' : 'text.secondary'}>
                    {generationStatus.step}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {generationStatus.progress}%
                  </Typography>
                </Box>
                <LinearProgress
                  variant="determinate"
                  value={generationStatus.progress}
                  color={generationStatus.error ? 'error' : 'primary'}
                  sx={{ height: 6, borderRadius: 3 }}
                />
              </Box>
            )}
          </Paper>
        </Grid>

        {/* Existing Timetables */}
        <Grid item xs={12} lg={5}>
          <Paper sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6">Existing Timetables</Typography>
              <IconButton onClick={fetchExistingTimetables} size="small">
                <Refresh />
              </IconButton>
            </Box>

            <Grid container spacing={1} sx={{ mb: 2 }}>
              <Grid item xs={6}>
                <TextField
                  fullWidth
                  select
                  label="Academic Year"
                  value={timetableFilter.academic_year}
                  onChange={(e) => setTimetableFilter((prev) => ({ ...prev, academic_year: e.target.value }))}
                  size="small"
                >
                  <MenuItem value="">All</MenuItem>
                  {ACADEMIC_YEARS.map((y) => (
                    <MenuItem key={y} value={y}>{y}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={6}>
                <TextField
                  fullWidth
                  select
                  label="Semester"
                  value={timetableFilter.semester}
                  onChange={(e) => setTimetableFilter((prev) => ({ ...prev, semester: e.target.value }))}
                  size="small"
                >
                  <MenuItem value="">All</MenuItem>
                  {SEMESTER_OPTIONS.map((s) => (
                    <MenuItem key={s} value={s}>{s}</MenuItem>
                  ))}
                </TextField>
              </Grid>
            </Grid>

            {fetchingTimetables ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
                <CircularProgress size={28} />
              </Box>
            ) : existingTimetables.length > 0 ? (
              <Box sx={{ maxHeight: 400, overflow: 'auto' }}>
                {existingTimetables.map((tt) => (
                  <Card key={tt.id} variant="outlined" sx={{ mb: 1 }}>
                    <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Box>
                          <Typography variant="body2" fontWeight={600}>
                            {tt.academic_year} — {tt.semester}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {tt.department_name || tt.section || ''} {tt.year ? `Year ${tt.year}` : ''}
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center' }}>
                          {tt.is_published && <Chip label="Published" size="small" color="success" />}
                          <Tooltip title="View Timetable">
                            <IconButton size="small" onClick={() => handleViewTimetable(tt.id)}>
                              <Visibility fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </Box>
                      </Box>
                    </CardContent>
                  </Card>
                ))}
              </Box>
            ) : (
              <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 3 }}>
                No timetables found.
              </Typography>
            )}
          </Paper>
        </Grid>
      </Grid>

      {/* View Generated Timetable */}
      {viewTimetable && (
        <Box sx={{ mt: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6">Generated Timetable View</Typography>
            <Button variant="text" onClick={() => setViewTimetable(null)}>
              Close
            </Button>
          </Box>
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress />
            </Box>
          ) : (
            <WeeklyView timetable={viewTimetable} />
          )}
        </Box>
      )}
    </Layout>
  );
};

export default TimetableGenerationPage;
