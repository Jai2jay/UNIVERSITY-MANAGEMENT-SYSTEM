import React from 'react';
import {
  Card, CardContent, Typography, List, ListItem, ListItemText,
  Chip, Box, Divider,
} from '@mui/material';
import { Event as EventIcon } from '@mui/icons-material';
import { formatDate, formatTime } from '../../utils/formatters';

const UpcomingExamsCard = ({ exams = [] }) => (
  <Card>
    <CardContent>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
        <EventIcon sx={{ mr: 1, color: 'warning.main' }} />
        <Typography variant="h6">Upcoming Exams</Typography>
      </Box>
      {exams.length === 0 ? (
        <Typography color="text.secondary" align="center" sx={{ py: 4 }}>
          No upcoming exams
        </Typography>
      ) : (
        <List disablePadding>
          {exams.map((exam, idx) => (
            <React.Fragment key={idx}>
              <ListItem sx={{ px: 0 }}>
                <ListItemText
                  primary={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Typography variant="subtitle2">{exam.course_name}</Typography>
                      <Chip label={exam.exam_type} size="small" variant="outlined" />
                    </Box>
                  }
                  secondary={
                    <>
                      <Typography variant="body2" component="span">
                        {formatDate(exam.date || exam.exam_date)} &bull;{' '}
                        {exam.time || `${formatTime(exam.start_time)} - ${formatTime(exam.end_time)}`}
                      </Typography>
                      <br />
                      <Typography variant="body2" component="span" color="text.secondary">
                        Room: {exam.room || exam.room_number}
                      </Typography>
                      {exam.days_remaining != null && (
                        <>
                          {' '}&bull;{' '}
                          <Chip
                            label={exam.days_remaining <= 0 ? 'Today' : `${exam.days_remaining} days`}
                            size="small"
                            color={exam.days_remaining <= 3 ? 'error' : 'default'}
                          />
                        </>
                      )}
                    </>
                  }
                />
              </ListItem>
              {idx < exams.length - 1 && <Divider />}
            </React.Fragment>
          ))}
        </List>
      )}
    </CardContent>
  </Card>
);

export default UpcomingExamsCard;
