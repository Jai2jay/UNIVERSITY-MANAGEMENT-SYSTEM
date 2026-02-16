import React, { useMemo } from 'react';
import {
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  Chip,
  useTheme,
} from '@mui/material';
import { formatTime } from '../../utils/formatters';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const TimetableView = ({ timetable = [] }) => {
  const theme = useTheme();

  const timeSlots = useMemo(() => {
    if (!timetable.length) return [];
    const slots = new Set();
    timetable.forEach(({ start_time, end_time }) => {
      if (start_time && end_time) {
        slots.add(`${start_time}-${end_time}`);
      }
    });
    return Array.from(slots).sort((a, b) => a.localeCompare(b));
  }, [timetable]);

  const getEntry = (day, slot) => {
    const [start, end] = slot.split('-');
    return timetable.filter(
      (entry) =>
        entry.day_of_week === day &&
        entry.start_time === start &&
        entry.end_time === end
    );
  };

  if (!timetable.length) {
    return (
      <Paper sx={{ p: 4, textAlign: 'center' }}>
        <Typography color="text.secondary">No timetable data available.</Typography>
      </Paper>
    );
  }

  return (
    <TableContainer component={Paper} sx={{ overflowX: 'auto' }}>
      <Table size="small" sx={{ minWidth: 900 }}>
        <TableHead>
          <TableRow>
            <TableCell
              sx={{
                fontWeight: 'bold',
                bgcolor: theme.palette.primary.main,
                color: theme.palette.primary.contrastText,
                minWidth: 120,
              }}
            >
              Time
            </TableCell>
            {DAYS.map((day) => (
              <TableCell
                key={day}
                align="center"
                sx={{
                  fontWeight: 'bold',
                  bgcolor: theme.palette.primary.main,
                  color: theme.palette.primary.contrastText,
                  minWidth: 140,
                }}
              >
                {day}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {timeSlots.map((slot) => {
            const [start, end] = slot.split('-');
            return (
              <TableRow key={slot} hover>
                <TableCell
                  sx={{
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                    bgcolor: theme.palette.grey[50],
                  }}
                >
                  {formatTime(start)} – {formatTime(end)}
                </TableCell>
                {DAYS.map((day) => {
                  const entries = getEntry(day, slot);
                  return (
                    <TableCell key={day} align="center" sx={{ p: 1, verticalAlign: 'top' }}>
                      {entries.map((entry, idx) => (
                        <Box
                          key={idx}
                          sx={{
                            p: 1,
                            mb: entries.length > 1 && idx < entries.length - 1 ? 0.5 : 0,
                            borderRadius: 1,
                            bgcolor:
                              entry.course_type === 'Lab'
                                ? theme.palette.success.light + '30'
                                : theme.palette.info.light + '30',
                            border: `1px solid ${
                              entry.course_type === 'Lab'
                                ? theme.palette.success.light
                                : theme.palette.info.light
                            }`,
                          }}
                        >
                          <Typography variant="body2" fontWeight={600} noWrap>
                            {entry.course_name}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" display="block">
                            {entry.course_code}
                          </Typography>
                          <Typography variant="caption" display="block">
                            {entry.room_number} {entry.room_name ? `(${entry.room_name})` : ''}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" display="block">
                            {entry.faculty_name}
                          </Typography>
                          {entry.section && (
                            <Chip
                              label={`Sec ${entry.section}`}
                              size="small"
                              sx={{ mt: 0.5, height: 20, fontSize: '0.65rem' }}
                            />
                          )}
                        </Box>
                      ))}
                    </TableCell>
                  );
                })}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
};

export default TimetableView;
