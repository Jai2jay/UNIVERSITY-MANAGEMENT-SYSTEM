import React from 'react';
import { Grid, Card, CardContent, Typography, Box, useTheme, alpha } from '@mui/material';
import {
  EventAvailable,
  CheckCircle,
  Cancel,
  Schedule,
  EventBusy,
  TrendingUp,
} from '@mui/icons-material';
import { formatPercentage } from '../../utils/formatters';

const AttendanceStats = ({ stats = {} }) => {
  const theme = useTheme();

  const statCards = [
    {
      label: 'Total Classes',
      value: stats.total_classes ?? 0,
      icon: <EventAvailable />,
      color: theme.palette.primary.main,
    },
    {
      label: 'Attended',
      value: stats.attended ?? 0,
      icon: <CheckCircle />,
      color: theme.palette.success.main,
    },
    {
      label: 'Absent',
      value: stats.absent ?? 0,
      icon: <Cancel />,
      color: theme.palette.error.main,
    },
    {
      label: 'Late',
      value: stats.late ?? 0,
      icon: <Schedule />,
      color: theme.palette.warning.main,
    },
    {
      label: 'Excused',
      value: stats.excused ?? 0,
      icon: <EventBusy />,
      color: theme.palette.info.main,
    },
    {
      label: 'Overall Percentage',
      value: formatPercentage(stats.overall_percentage),
      icon: <TrendingUp />,
      color:
        (stats.overall_percentage ?? 0) >= 75
          ? theme.palette.success.main
          : (stats.overall_percentage ?? 0) >= 65
          ? theme.palette.warning.main
          : theme.palette.error.main,
    },
  ];

  return (
    <Grid container spacing={2}>
      {statCards.map((card) => (
        <Grid item xs={6} sm={4} md={2} key={card.label}>
          <Card
            sx={{
              height: '100%',
              borderTop: `3px solid ${card.color}`,
              '&:hover': {
                boxShadow: theme.shadows[4],
                transform: 'translateY(-2px)',
                transition: 'all 0.2s',
              },
            }}
          >
            <CardContent sx={{ textAlign: 'center', py: 2 }}>
              <Box
                sx={{
                  display: 'inline-flex',
                  p: 1,
                  borderRadius: '50%',
                  bgcolor: alpha(card.color, 0.1),
                  color: card.color,
                  mb: 1,
                }}
              >
                {card.icon}
              </Box>
              <Typography variant="h5" fontWeight={700} sx={{ color: card.color }}>
                {card.value}
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.2 }}>
                {card.label}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      ))}
    </Grid>
  );
};

export default AttendanceStats;
