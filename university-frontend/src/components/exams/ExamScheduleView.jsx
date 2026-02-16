import React, { useMemo } from 'react';
import { Box, Typography, Divider, Paper } from '@mui/material';
import ExamCard from './ExamCard';
import { formatDate } from '../../utils/formatters';

const ExamScheduleView = ({ exams = [] }) => {
  const groupedExams = useMemo(() => {
    const groups = {};
    const sorted = [...exams].sort(
      (a, b) => new Date(a.exam_date) - new Date(b.exam_date)
    );
    sorted.forEach((exam) => {
      const dateKey = exam.exam_date || 'Unscheduled';
      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(exam);
    });
    return groups;
  }, [exams]);

  if (!exams.length) {
    return (
      <Paper sx={{ p: 4, textAlign: 'center' }}>
        <Typography color="text.secondary">No exams scheduled.</Typography>
      </Paper>
    );
  }

  return (
    <Box>
      {Object.entries(groupedExams).map(([date, dateExams], groupIdx) => (
        <Box key={date} sx={{ mb: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 2, gap: 1 }}>
            <Typography variant="h6" fontWeight={700}>
              {date === 'Unscheduled' ? date : formatDate(date)}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              ({dateExams.length} exam{dateExams.length !== 1 ? 's' : ''})
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {dateExams.map((exam, idx) => (
              <ExamCard key={idx} exam={exam} />
            ))}
          </Box>

          {groupIdx < Object.keys(groupedExams).length - 1 && (
            <Divider sx={{ mt: 3 }} />
          )}
        </Box>
      ))}
    </Box>
  );
};

export default ExamScheduleView;
