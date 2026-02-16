import React, { useState, useEffect, useMemo } from 'react';
import {
  Paper,
  Typography,
  Box,
  useTheme,
  alpha,
} from '@mui/material';
import { Event, HourglassTop } from '@mui/icons-material';

const ExamCountdown = ({ examDate, examName }) => {
  const theme = useTheme();

  const targetDate = useMemo(() => {
    if (!examDate) return null;
    return new Date(examDate);
  }, [examDate]);

  const calculateTimeLeft = () => {
    if (!targetDate) return null;
    const now = new Date();
    const diff = targetDate.getTime() - now.getTime();
    if (diff <= 0) return { days: 0, hours: 0, minutes: 0, passed: true };
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    return { days, hours, minutes, passed: false };
  };

  const [timeLeft, setTimeLeft] = useState(calculateTimeLeft);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 60000); // update every minute
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetDate]);

  if (!targetDate || !timeLeft) {
    return null;
  }

  const isUrgent = !timeLeft.passed && timeLeft.days <= 3;
  const accentColor = timeLeft.passed
    ? theme.palette.grey[500]
    : isUrgent
    ? theme.palette.error.main
    : theme.palette.primary.main;

  const TimeUnit = ({ value, label }) => (
    <Box sx={{ textAlign: 'center', minWidth: 70 }}>
      <Box
        sx={{
          bgcolor: alpha(accentColor, 0.1),
          borderRadius: 2,
          px: 2,
          py: 1,
          mb: 0.5,
        }}
      >
        <Typography variant="h4" fontWeight={800} sx={{ color: accentColor }}>
          {String(value).padStart(2, '0')}
        </Typography>
      </Box>
      <Typography variant="caption" color="text.secondary" fontWeight={600}>
        {label}
      </Typography>
    </Box>
  );

  return (
    <Paper
      sx={{
        p: 3,
        textAlign: 'center',
        border: `1px solid ${alpha(accentColor, 0.3)}`,
        borderTop: `3px solid ${accentColor}`,
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1, mb: 2 }}>
        {timeLeft.passed ? (
          <Event sx={{ color: accentColor }} />
        ) : (
          <HourglassTop sx={{ color: accentColor }} />
        )}
        <Typography variant="subtitle1" fontWeight={700}>
          {examName || 'Upcoming Exam'}
        </Typography>
      </Box>

      {timeLeft.passed ? (
        <Typography variant="body1" color="text.secondary">
          This exam has already passed.
        </Typography>
      ) : (
        <>
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'center',
              gap: 2,
              mb: 2,
            }}
          >
            <TimeUnit value={timeLeft.days} label="Days" />
            <Typography variant="h4" sx={{ alignSelf: 'flex-start', mt: 1.5, color: 'text.secondary' }}>
              :
            </Typography>
            <TimeUnit value={timeLeft.hours} label="Hours" />
            <Typography variant="h4" sx={{ alignSelf: 'flex-start', mt: 1.5, color: 'text.secondary' }}>
              :
            </Typography>
            <TimeUnit value={timeLeft.minutes} label="Minutes" />
          </Box>
          {isUrgent && (
            <Typography variant="body2" color="error" fontWeight={600}>
              Exam is approaching soon!
            </Typography>
          )}
        </>
      )}
    </Paper>
  );
};

export default ExamCountdown;
