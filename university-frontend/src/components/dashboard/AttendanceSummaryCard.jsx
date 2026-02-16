import React from 'react';
import {
  Card, CardContent, Typography, List, ListItem, ListItemText,
  LinearProgress, Box, Alert, Chip,
} from '@mui/material';
import { CheckCircle as CheckCircleIcon } from '@mui/icons-material';

const getStatusColor = (pct) => {
  if (pct >= 75) return 'success';
  if (pct >= 65) return 'warning';
  return 'error';
};

const AttendanceSummaryCard = ({ summary, warnings = [] }) => (
  <Card>
    <CardContent>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
        <CheckCircleIcon sx={{ mr: 1, color: 'success.main' }} />
        <Typography variant="h6">Attendance Summary</Typography>
      </Box>

      {summary && (
        <Box sx={{ mb: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
            <Typography variant="body2">Overall</Typography>
            <Typography variant="body2" fontWeight="bold">
              {summary.overall_percentage?.toFixed(1) ?? 0}%
            </Typography>
          </Box>
          <LinearProgress
            variant="determinate"
            value={Math.min(summary.overall_percentage || 0, 100)}
            color={getStatusColor(summary.overall_percentage)}
            sx={{ height: 8, borderRadius: 4 }}
          />
        </Box>
      )}

      {warnings.length > 0 && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          <Typography variant="body2" fontWeight="bold">
            {warnings.length} course(s) below 75% attendance!
          </Typography>
        </Alert>
      )}

      <Typography variant="subtitle2" sx={{ mb: 1 }}>
        Course-wise
      </Typography>
      <List dense disablePadding>
        {(summary?.courses || []).map((course, idx) => (
          <ListItem key={idx} sx={{ px: 0 }}>
            <ListItemText
              primary={
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="body2">{course.course_name}</Typography>
                  <Chip
                    label={`${course.percentage?.toFixed(1)}%`}
                    size="small"
                    color={getStatusColor(course.percentage)}
                  />
                </Box>
              }
              secondary={
                <Box sx={{ mt: 0.5 }}>
                  <LinearProgress
                    variant="determinate"
                    value={Math.min(course.percentage || 0, 100)}
                    color={getStatusColor(course.percentage)}
                    sx={{ height: 4, borderRadius: 2 }}
                  />
                  <Typography variant="caption" color="text.secondary">
                    {course.attended} / {course.total_classes} classes
                  </Typography>
                </Box>
              }
            />
          </ListItem>
        ))}
      </List>
    </CardContent>
  </Card>
);

export default AttendanceSummaryCard;
