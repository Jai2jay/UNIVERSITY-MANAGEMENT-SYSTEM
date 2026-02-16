import React from 'react';
import {
  Box,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  ToggleButton,
  ToggleButtonGroup,
  Paper,
} from '@mui/material';
import { CalendarViewWeek, ViewDay } from '@mui/icons-material';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const SEMESTERS = [
  { value: 'Fall', label: 'Fall' },
  { value: 'Spring', label: 'Spring' },
  { value: 'Summer', label: 'Summer' },
];

const currentYear = new Date().getFullYear();
const ACADEMIC_YEARS = Array.from({ length: 5 }, (_, i) => {
  const y = currentYear - 2 + i;
  return { value: `${y}-${y + 1}`, label: `${y}-${y + 1}` };
});

const TimetableFilters = ({ filters = {}, onFilterChange }) => {
  const handleChange = (field) => (event) => {
    onFilterChange({ ...filters, [field]: event.target.value });
  };

  const handleViewChange = (_event, newView) => {
    if (newView !== null) {
      onFilterChange({ ...filters, view: newView });
    }
  };

  return (
    <Paper sx={{ p: 2, mb: 2 }}>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 2,
          alignItems: 'center',
        }}
      >
        <FormControl size="small" sx={{ minWidth: 160 }}>
          <InputLabel id="academic-year-label">Academic Year</InputLabel>
          <Select
            labelId="academic-year-label"
            value={filters.academic_year || ''}
            label="Academic Year"
            onChange={handleChange('academic_year')}
          >
            <MenuItem value="">
              <em>All</em>
            </MenuItem>
            {ACADEMIC_YEARS.map((ay) => (
              <MenuItem key={ay.value} value={ay.value}>
                {ay.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl size="small" sx={{ minWidth: 130 }}>
          <InputLabel id="semester-label">Semester</InputLabel>
          <Select
            labelId="semester-label"
            value={filters.semester || ''}
            label="Semester"
            onChange={handleChange('semester')}
          >
            <MenuItem value="">
              <em>All</em>
            </MenuItem>
            {SEMESTERS.map((s) => (
              <MenuItem key={s.value} value={s.value}>
                {s.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel id="day-label">Day</InputLabel>
          <Select
            labelId="day-label"
            value={filters.day_of_week || ''}
            label="Day"
            onChange={handleChange('day_of_week')}
          >
            <MenuItem value="">
              <em>All Days</em>
            </MenuItem>
            {DAYS.map((d) => (
              <MenuItem key={d} value={d}>
                {d}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <Box sx={{ ml: 'auto' }}>
          <ToggleButtonGroup
            value={filters.view || 'weekly'}
            exclusive
            onChange={handleViewChange}
            size="small"
          >
            <ToggleButton value="weekly">
              <CalendarViewWeek sx={{ mr: 0.5 }} fontSize="small" />
              Weekly
            </ToggleButton>
            <ToggleButton value="daily">
              <ViewDay sx={{ mr: 0.5 }} fontSize="small" />
              Daily
            </ToggleButton>
          </ToggleButtonGroup>
        </Box>
      </Box>
    </Paper>
  );
};

export default TimetableFilters;
