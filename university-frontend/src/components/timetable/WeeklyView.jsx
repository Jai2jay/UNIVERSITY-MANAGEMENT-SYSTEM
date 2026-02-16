import React, { useMemo } from 'react';
import {
  Box,
  Paper,
  Typography,
  Card,
  CardContent,
  useTheme,
  alpha,
} from '@mui/material';
import { School, Science } from '@mui/icons-material';
import { formatTime } from '../../utils/formatters';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const THEORY_COLORS = ['#1976d2', '#7b1fa2', '#0288d1', '#303f9f', '#512da8', '#0097a7'];
const LAB_COLORS = ['#2e7d32', '#388e3c', '#1b5e20', '#33691e', '#4caf50', '#00796b'];

const WeeklyView = ({ timetable = [] }) => {
  const theme = useTheme();

  const timeSlots = useMemo(() => {
    if (!timetable.length) return [];
    const slots = new Set();
    timetable.forEach(({ start_time, end_time }) => {
      if (start_time && end_time) slots.add(`${start_time}-${end_time}`);
    });
    return Array.from(slots).sort((a, b) => a.localeCompare(b));
  }, [timetable]);

  const courseColorMap = useMemo(() => {
    const map = {};
    let theoryIdx = 0;
    let labIdx = 0;
    timetable.forEach((entry) => {
      const key = entry.course_code || entry.course_name;
      if (!map[key]) {
        if (entry.course_type === 'Lab') {
          map[key] = LAB_COLORS[labIdx % LAB_COLORS.length];
          labIdx++;
        } else {
          map[key] = THEORY_COLORS[theoryIdx % THEORY_COLORS.length];
          theoryIdx++;
        }
      }
    });
    return map;
  }, [timetable]);

  const getEntries = (day, slot) => {
    const [start, end] = slot.split('-');
    return timetable.filter(
      (e) => e.day_of_week === day && e.start_time === start && e.end_time === end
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
    <Paper sx={{ overflow: 'auto' }}>
      <Box sx={{ display: 'grid', gridTemplateColumns: '100px repeat(6, 1fr)', minWidth: 900 }}>
        {/* Header row */}
        <Box
          sx={{
            p: 1,
            bgcolor: theme.palette.primary.main,
            color: theme.palette.primary.contrastText,
            fontWeight: 'bold',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRight: `1px solid ${theme.palette.divider}`,
          }}
        >
          <Typography variant="subtitle2" fontWeight="bold">
            Time
          </Typography>
        </Box>
        {DAYS.map((day) => (
          <Box
            key={day}
            sx={{
              p: 1,
              bgcolor: theme.palette.primary.main,
              color: theme.palette.primary.contrastText,
              textAlign: 'center',
              borderRight: `1px solid ${alpha(theme.palette.common.white, 0.2)}`,
            }}
          >
            <Typography variant="subtitle2" fontWeight="bold">
              {day}
            </Typography>
          </Box>
        ))}

        {/* Time slot rows */}
        {timeSlots.map((slot, rowIdx) => {
          const [start, end] = slot.split('-');
          return (
            <React.Fragment key={slot}>
              <Box
                sx={{
                  p: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  bgcolor: rowIdx % 2 === 0 ? theme.palette.grey[50] : 'white',
                  borderRight: `1px solid ${theme.palette.divider}`,
                  borderBottom: `1px solid ${theme.palette.divider}`,
                }}
              >
                <Typography variant="caption" fontWeight={600}>
                  {formatTime(start)}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {formatTime(end)}
                </Typography>
              </Box>
              {DAYS.map((day) => {
                const entries = getEntries(day, slot);
                return (
                  <Box
                    key={day}
                    sx={{
                      p: 0.5,
                      bgcolor: rowIdx % 2 === 0 ? theme.palette.grey[50] : 'white',
                      borderRight: `1px solid ${theme.palette.divider}`,
                      borderBottom: `1px solid ${theme.palette.divider}`,
                      minHeight: 80,
                    }}
                  >
                    {entries.map((entry, idx) => {
                      const colorKey = entry.course_code || entry.course_name;
                      const bgColor = courseColorMap[colorKey] || theme.palette.grey[500];
                      const isLab = entry.course_type === 'Lab';
                      return (
                        <Card
                          key={idx}
                          sx={{
                            mb: idx < entries.length - 1 ? 0.5 : 0,
                            bgcolor: alpha(bgColor, 0.15),
                            border: `1px solid ${alpha(bgColor, 0.4)}`,
                            borderLeft: `4px solid ${bgColor}`,
                            boxShadow: 'none',
                            '&:hover': {
                              boxShadow: theme.shadows[2],
                              transform: 'scale(1.02)',
                              transition: 'all 0.2s',
                            },
                          }}
                        >
                          <CardContent sx={{ p: '6px !important', '&:last-child': { pb: '6px' } }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.25 }}>
                              {isLab ? (
                                <Science sx={{ fontSize: 14, color: bgColor }} />
                              ) : (
                                <School sx={{ fontSize: 14, color: bgColor }} />
                              )}
                              <Typography
                                variant="caption"
                                fontWeight={700}
                                noWrap
                                sx={{ color: bgColor }}
                              >
                                {entry.course_name}
                              </Typography>
                            </Box>
                            <Typography variant="caption" display="block" noWrap color="text.secondary">
                              📍 {entry.room_number}
                            </Typography>
                            <Typography variant="caption" display="block" noWrap color="text.secondary">
                              👤 {entry.faculty_name}
                            </Typography>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </Box>
                );
              })}
            </React.Fragment>
          );
        })}
      </Box>
    </Paper>
  );
};

export default WeeklyView;
