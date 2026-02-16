import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  CircularProgress,
  Alert,
  Chip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Divider,
} from '@mui/material';
import {
  CalendarToday as CalendarIcon,
  AccessTime as TimeIcon,
  Room as RoomIcon,
  Person as PersonIcon,
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import Layout from '../../components/common/Layout';
import { useAuth } from '../../context/AuthContext';
import facultyService from '../../api/facultyService';

const roleColor = {
  Primary: 'primary',
  Assistant: 'secondary',
  Invigilator: 'info',
};

const FacultyExamsPage = () => {
  const { user } = useAuth();
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [roleFilter, setRoleFilter] = useState('');
  const [examTypeFilter, setExamTypeFilter] = useState('');

  useEffect(() => {
    const fetchExams = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await facultyService.getFacultyExams(user.profile_id);
        setExams(Array.isArray(data) ? data : data?.results || data?.exams || []);
      } catch (err) {
        const message = err.response?.data?.message || 'Failed to load exam supervisions';
        setError(message);
        toast.error(message);
      } finally {
        setLoading(false);
      }
    };

    if (user?.id) {
      fetchExams();
    }
  }, [user?.id]);

  // Unique roles and exam types for filters
  const roles = useMemo(() => {
    const set = new Set(exams.map((e) => e.supervision_role || e.role).filter(Boolean));
    return Array.from(set);
  }, [exams]);

  const examTypes = useMemo(() => {
    const set = new Set(exams.map((e) => e.exam_type).filter(Boolean));
    return Array.from(set);
  }, [exams]);

  // Filtered exams
  const filteredExams = useMemo(() => {
    return exams.filter((e) => {
      if (roleFilter && (e.supervision_role || e.role) !== roleFilter) return false;
      if (examTypeFilter && e.exam_type !== examTypeFilter) return false;
      return true;
    });
  }, [exams, roleFilter, examTypeFilter]);

  // Sort by date (upcoming first)
  const sortedExams = useMemo(() => {
    return [...filteredExams].sort((a, b) => {
      const dateA = new Date(a.exam_date || a.date || 0);
      const dateB = new Date(b.exam_date || b.date || 0);
      return dateA - dateB;
    });
  }, [filteredExams]);

  if (loading) {
    return (
      <Layout>
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
          <CircularProgress />
        </Box>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <Alert severity="error" sx={{ mt: 2 }}>
          {error}
        </Alert>
      </Layout>
    );
  }

  return (
    <Layout>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" fontWeight="bold" gutterBottom>
          Exam Supervisions
        </Typography>

        {/* Filters */}
        <Card sx={{ mb: 3 }}>
          <CardContent sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
            {roles.length > 0 && (
              <FormControl size="small" sx={{ minWidth: 200 }}>
                <InputLabel>Filter by Role</InputLabel>
                <Select
                  value={roleFilter}
                  label="Filter by Role"
                  onChange={(e) => setRoleFilter(e.target.value)}
                >
                  <MenuItem value="">All Roles</MenuItem>
                  {roles.map((role) => (
                    <MenuItem key={role} value={role}>
                      {role}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}

            {examTypes.length > 0 && (
              <FormControl size="small" sx={{ minWidth: 220 }}>
                <InputLabel>Filter by Exam Type</InputLabel>
                <Select
                  value={examTypeFilter}
                  label="Filter by Exam Type"
                  onChange={(e) => setExamTypeFilter(e.target.value)}
                >
                  <MenuItem value="">All Types</MenuItem>
                  {examTypes.map((type) => (
                    <MenuItem key={type} value={type}>
                      {type}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}

            {(roleFilter || examTypeFilter) && (
              <Chip
                label="Clear Filters"
                onDelete={() => {
                  setRoleFilter('');
                  setExamTypeFilter('');
                }}
                size="small"
              />
            )}
          </CardContent>
        </Card>

        {/* Exam Cards */}
        {sortedExams.length === 0 ? (
          <Alert severity="info">
            {exams.length === 0
              ? 'No exam supervisions assigned.'
              : 'No exams match the selected filters.'}
          </Alert>
        ) : (
          <Grid container spacing={3}>
            {sortedExams.map((exam, idx) => {
              const role = exam.supervision_role || exam.role || 'Supervisor';
              const examDate = exam.exam_date || exam.date;
              const isPast = examDate && new Date(examDate) < new Date();

              return (
                <Grid item xs={12} sm={6} md={4} key={exam.id || idx}>
                  <Card
                    sx={{
                      height: '100%',
                      opacity: isPast ? 0.7 : 1,
                      borderLeft: `4px solid`,
                      borderLeftColor:
                        role === 'Primary'
                          ? 'primary.main'
                          : role === 'Assistant'
                            ? 'secondary.main'
                            : 'info.main',
                    }}
                  >
                    <CardContent>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                        <Typography variant="h6" fontWeight="bold">
                          {exam.course_name || exam.subject || exam.title || 'Exam'}
                        </Typography>
                        <Chip
                          label={role}
                          size="small"
                          color={roleColor[role] || 'default'}
                        />
                      </Box>

                      {exam.course_code && (
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                          {exam.course_code}
                        </Typography>
                      )}

                      {exam.exam_type && (
                        <Chip
                          label={exam.exam_type}
                          size="small"
                          variant="outlined"
                          sx={{ mb: 1.5 }}
                        />
                      )}

                      <Divider sx={{ my: 1 }} />

                      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.8, mt: 1 }}>
                        {examDate && (
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <CalendarIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                            <Typography variant="body2">
                              {new Date(examDate).toLocaleDateString('en-US', {
                                weekday: 'short',
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                              })}
                            </Typography>
                            {isPast && (
                              <Chip label="Completed" size="small" color="default" variant="outlined" />
                            )}
                          </Box>
                        )}

                        {(exam.start_time || exam.time) && (
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <TimeIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                            <Typography variant="body2">
                              {exam.start_time && exam.end_time
                                ? `${exam.start_time} - ${exam.end_time}`
                                : exam.time}
                            </Typography>
                          </Box>
                        )}

                        {(exam.room || exam.room_number || exam.venue) && (
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <RoomIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                            <Typography variant="body2">
                              {exam.room || exam.room_number || exam.venue}
                            </Typography>
                          </Box>
                        )}

                        {exam.total_students && (
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <PersonIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                            <Typography variant="body2">
                              {exam.total_students} student{exam.total_students !== 1 ? 's' : ''}
                            </Typography>
                          </Box>
                        )}
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>
              );
            })}
          </Grid>
        )}
      </Box>
    </Layout>
  );
};

export default FacultyExamsPage;
