import React from 'react';
import {
  Card,
  CardContent,
  Typography,
  Box,
  Chip,
  Grid,
  Divider,
  useTheme,
  alpha,
} from '@mui/material';
import {
  CalendarToday,
  AccessTime,
  Room,
  Timer,
  Grade,
  MenuBook,
} from '@mui/icons-material';
import { formatDate, formatTime } from '../../utils/formatters';

const EXAM_TYPE_CONFIG = {
  Midterm: { color: '#1976d2', label: 'Midterm' },
  Final: { color: '#d32f2f', label: 'Final' },
  Quiz: { color: '#ed6c02', label: 'Quiz' },
  Assignment: { color: '#2e7d32', label: 'Assignment' },
  Internal: { color: '#7b1fa2', label: 'Internal' },
  Practical: { color: '#0288d1', label: 'Practical' },
};

const ExamCard = ({ exam = {} }) => {
  const theme = useTheme();

  const typeConfig = EXAM_TYPE_CONFIG[exam.exam_type] || {
    color: theme.palette.grey[600],
    label: exam.exam_type || 'Exam',
  };

  return (
    <Card
      sx={{
        borderLeft: `4px solid ${typeConfig.color}`,
        '&:hover': {
          boxShadow: theme.shadows[4],
          transform: 'translateY(-1px)',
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
            mb: 1.5,
          }}
        >
          <Box>
            <Typography variant="h6" fontWeight={700}>
              {exam.exam_name || 'Unnamed Exam'}
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.5 }}>
              <MenuBook fontSize="small" color="action" />
              <Typography variant="body2" color="text.secondary">
                {exam.course_name} ({exam.course_code})
              </Typography>
            </Box>
          </Box>
          <Chip
            label={typeConfig.label}
            size="small"
            sx={{
              bgcolor: alpha(typeConfig.color, 0.1),
              color: typeConfig.color,
              fontWeight: 600,
              borderColor: typeConfig.color,
            }}
            variant="outlined"
          />
        </Box>

        <Divider sx={{ mb: 1.5 }} />

        <Grid container spacing={2}>
          <Grid item xs={6} sm={3}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <CalendarToday fontSize="small" color="action" />
              <Box>
                <Typography variant="caption" color="text.secondary" display="block">
                  Date
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  {formatDate(exam.exam_date)}
                </Typography>
              </Box>
            </Box>
          </Grid>

          <Grid item xs={6} sm={3}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <AccessTime fontSize="small" color="action" />
              <Box>
                <Typography variant="caption" color="text.secondary" display="block">
                  Time
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  {formatTime(exam.start_time)} – {formatTime(exam.end_time)}
                </Typography>
              </Box>
            </Box>
          </Grid>

          <Grid item xs={6} sm={2}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <Timer fontSize="small" color="action" />
              <Box>
                <Typography variant="caption" color="text.secondary" display="block">
                  Duration
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  {exam.duration_minutes ? `${exam.duration_minutes} min` : '—'}
                </Typography>
              </Box>
            </Box>
          </Grid>

          <Grid item xs={6} sm={2}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <Room fontSize="small" color="action" />
              <Box>
                <Typography variant="caption" color="text.secondary" display="block">
                  Room
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  {exam.room_number || '—'}
                </Typography>
              </Box>
            </Box>
          </Grid>

          <Grid item xs={6} sm={2}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <Grade fontSize="small" color="action" />
              <Box>
                <Typography variant="caption" color="text.secondary" display="block">
                  Total Marks
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  {exam.total_marks ?? '—'}
                </Typography>
              </Box>
            </Box>
          </Grid>
        </Grid>
      </CardContent>
    </Card>
  );
};

export default ExamCard;
