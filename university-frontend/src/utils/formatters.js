import { format, parseISO, formatDistanceToNow, differenceInDays } from 'date-fns';

export const formatDate = (date) => {
  if (!date) return '';
  try {
    return format(typeof date === 'string' ? parseISO(date) : date, 'MMM dd, yyyy');
  } catch {
    return date;
  }
};

export const formatDateTime = (date) => {
  if (!date) return '';
  try {
    return format(typeof date === 'string' ? parseISO(date) : date, 'MMM dd, yyyy hh:mm a');
  } catch {
    return date;
  }
};

export const formatTime = (time) => {
  if (!time) return '';
  try {
    const [h, m] = time.split(':');
    const hour = parseInt(h, 10);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${m} ${ampm}`;
  } catch {
    return time;
  }
};

export const timeAgo = (date) => {
  if (!date) return '';
  try {
    return formatDistanceToNow(typeof date === 'string' ? parseISO(date) : date, {
      addSuffix: true,
    });
  } catch {
    return date;
  }
};

export const daysUntil = (date) => {
  if (!date) return 0;
  try {
    return differenceInDays(typeof date === 'string' ? parseISO(date) : date, new Date());
  } catch {
    return 0;
  }
};

export const formatPercentage = (value) => {
  if (value == null) return '0%';
  return `${Number(value).toFixed(1)}%`;
};

export const getAttendanceColor = (percentage) => {
  if (percentage >= 75) return 'success';
  if (percentage >= 65) return 'warning';
  return 'error';
};

export const truncateText = (text, maxLength = 50) => {
  if (!text) return '';
  return text.length > maxLength ? `${text.substring(0, maxLength)}...` : text;
};
