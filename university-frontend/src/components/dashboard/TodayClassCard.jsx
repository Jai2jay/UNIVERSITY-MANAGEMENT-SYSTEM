import React from 'react';
import {
  Card, CardContent, Typography, List, ListItem, ListItemText,
  Chip, Box, Divider,
} from '@mui/material';
import { Schedule as ScheduleIcon } from '@mui/icons-material';
import { formatTime } from '../../utils/formatters';

const TodayClassCard = ({ classes = [] }) => (
  <Card>
    <CardContent>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
        <ScheduleIcon sx={{ mr: 1, color: 'primary.main' }} />
        <Typography variant="h6">Today's Classes</Typography>
      </Box>
      {classes.length === 0 ? (
        <Typography color="text.secondary" align="center" sx={{ py: 4 }}>
          No classes today
        </Typography>
      ) : (
        <List disablePadding>
          {classes.map((cls, idx) => (
            <React.Fragment key={idx}>
              <ListItem alignItems="flex-start" sx={{ px: 0 }}>
                <ListItemText
                  primary={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Typography variant="subtitle1">{cls.course_name}</Typography>
                      <Chip
                        label={cls.type || cls.course_type}
                        size="small"
                        color={cls.type === 'Lab' || cls.course_type === 'Lab' ? 'secondary' : 'primary'}
                      />
                    </Box>
                  }
                  secondary={
                    <>
                      <Typography variant="body2" component="span">
                        {cls.time || `${formatTime(cls.start_time)} - ${formatTime(cls.end_time)}`} &bull; {cls.room || cls.room_number}
                      </Typography>
                      <br />
                      <Typography variant="body2" color="text.secondary" component="span">
                        {cls.faculty || cls.faculty_name}
                      </Typography>
                    </>
                  }
                />
              </ListItem>
              {idx < classes.length - 1 && <Divider />}
            </React.Fragment>
          ))}
        </List>
      )}
    </CardContent>
  </Card>
);

export default TodayClassCard;
