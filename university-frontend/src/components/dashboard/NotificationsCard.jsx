import React from 'react';
import {
  Card, CardContent, Typography, List, ListItem, ListItemText,
  Box, Chip, Divider,
} from '@mui/material';
import { Notifications as NotificationsIcon } from '@mui/icons-material';
import { timeAgo } from '../../utils/formatters';

const priorityColor = { High: 'error', Medium: 'warning', Low: 'default' };

const NotificationsCard = ({ notifications = [] }) => (
  <Card>
    <CardContent>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
        <NotificationsIcon sx={{ mr: 1, color: 'info.main' }} />
        <Typography variant="h6">Notifications</Typography>
      </Box>
      {notifications.length === 0 ? (
        <Typography color="text.secondary" align="center" sx={{ py: 4 }}>
          No new notifications
        </Typography>
      ) : (
        <List disablePadding>
          {notifications.slice(0, 5).map((n, idx) => (
            <React.Fragment key={n.id || idx}>
              <ListItem sx={{ px: 0, opacity: n.is_read ? 0.6 : 1 }}>
                <ListItemText
                  primary={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Typography variant="subtitle2">{n.title}</Typography>
                      <Chip
                        label={n.priority}
                        size="small"
                        color={priorityColor[n.priority] || 'default'}
                      />
                    </Box>
                  }
                  secondary={
                    <>
                      <Typography variant="body2" component="span" sx={{
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}>
                        {n.message}
                      </Typography>
                      <br />
                      <Typography variant="caption" color="text.secondary">
                        {timeAgo(n.created_at)}
                      </Typography>
                    </>
                  }
                />
              </ListItem>
              {idx < Math.min(notifications.length, 5) - 1 && <Divider />}
            </React.Fragment>
          ))}
        </List>
      )}
    </CardContent>
  </Card>
);

export default NotificationsCard;
