import React, { useMemo } from 'react';
import {
  Box,
  Paper,
  Typography,
  Card,
  CardContent,
  Chip,
  Divider,
  useTheme,
  alpha,
} from '@mui/material';
import {
  AccessTime,
  Room,
  Person,
  MenuBook,
  Science,
} from '@mui/icons-material';
import { formatTime } from '../../utils/formatters';

const DailyView = ({ timetable = [], day = 'Monday' }) => {
  const theme = useTheme();

  const dayEntries = useMemo(() => {
    return timetable
      .filter((entry) => entry.day_of_week === day)
      .sort((a, b) => (a.start_time || '').localeCompare(b.start_time || ''));
  }, [timetable, day]);

  if (!dayEntries.length) {
    return (
      <Paper sx={{ p: 4, textAlign: 'center' }}>
        <Typography color="text.secondary">No classes scheduled for {day}.</Typography>
      </Paper>
    );
  }

  return (
    <Box>
      <Typography variant="h6" gutterBottom fontWeight={600}>
        {day}
        <Chip
          label={`${dayEntries.length} class${dayEntries.length !== 1 ? 'es' : ''}`}
          size="small"
          color="primary"
          sx={{ ml: 1.5, verticalAlign: 'middle' }}
        />
      </Typography>

      <Box sx={{ position: 'relative', pl: 4 }}>
        {/* Timeline line */}
        <Box
          sx={{
            position: 'absolute',
            left: 14,
            top: 0,
            bottom: 0,
            width: 2,
            bgcolor: theme.palette.primary.light,
          }}
        />

        {dayEntries.map((entry, idx) => {
          const isLab = entry.course_type === 'Lab';
          const accentColor = isLab ? theme.palette.success.main : theme.palette.primary.main;

          return (
            <Box key={idx} sx={{ position: 'relative', mb: 2 }}>
              {/* Timeline dot */}
              <Box
                sx={{
                  position: 'absolute',
                  left: -26,
                  top: 20,
                  width: 12,
                  height: 12,
                  borderRadius: '50%',
                  bgcolor: accentColor,
                  border: `2px solid ${theme.palette.background.paper}`,
                  boxShadow: `0 0 0 3px ${alpha(accentColor, 0.3)}`,
                  zIndex: 1,
                }}
              />

              <Card
                sx={{
                  borderLeft: `4px solid ${accentColor}`,
                  '&:hover': {
                    boxShadow: theme.shadows[4],
                    transform: 'translateY(-2px)',
                    transition: 'all 0.2s ease-in-out',
                  },
                }}
              >
                <CardContent>
                  <Box
                    sx={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      flexWrap: 'wrap',
                      gap: 1,
                    }}
                  >
                    <Box>
                      <Typography variant="subtitle1" fontWeight={700}>
                        {entry.course_name}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {entry.course_code}
                      </Typography>
                    </Box>
                    <Chip
                      icon={isLab ? <Science fontSize="small" /> : <MenuBook fontSize="small" />}
                      label={entry.course_type || 'Theory'}
                      size="small"
                      color={isLab ? 'success' : 'primary'}
                      variant="outlined"
                    />
                  </Box>

                  <Divider sx={{ my: 1.5 }} />

                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <AccessTime fontSize="small" color="action" />
                      <Typography variant="body2">
                        {formatTime(entry.start_time)} – {formatTime(entry.end_time)}
                      </Typography>
                    </Box>

                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <Room fontSize="small" color="action" />
                      <Typography variant="body2">
                        {entry.room_number}
                        {entry.room_name ? ` (${entry.room_name})` : ''}
                      </Typography>
                    </Box>

                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <Person fontSize="small" color="action" />
                      <Typography variant="body2">{entry.faculty_name}</Typography>
                    </Box>
                  </Box>

                  {(entry.section || entry.year) && (
                    <Box sx={{ display: 'flex', gap: 1, mt: 1.5 }}>
                      {entry.section && (
                        <Chip label={`Section ${entry.section}`} size="small" variant="outlined" />
                      )}
                      {entry.year && (
                        <Chip label={`Year ${entry.year}`} size="small" variant="outlined" />
                      )}
                    </Box>
                  )}
                </CardContent>
              </Card>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
};

export default DailyView;
