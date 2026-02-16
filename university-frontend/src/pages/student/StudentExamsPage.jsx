import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Typography,
  CircularProgress,
  Alert,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Card,
  CardContent,
  Grid,
} from '@mui/material';
import { toast } from 'react-toastify';
import Layout from '../../components/common/Layout';
import ExamScheduleView from '../../components/exams/ExamScheduleView';
import ExamCountdown from '../../components/exams/ExamCountdown';
import { useAuth } from '../../context/AuthContext';
import studentService from '../../api/studentService';

const StudentExamsPage = () => {
  const { user } = useAuth();
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [examTypeFilter, setExamTypeFilter] = useState('');

  useEffect(() => {
    const fetchExams = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await studentService.getStudentExams(user.profile_id);
        setExams(Array.isArray(data) ? data : data?.results || data?.exams || []);
      } catch (err) {
        const message = err.response?.data?.message || 'Failed to load exams';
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

  // Get unique exam types for filter
  const examTypes = useMemo(() => {
    const types = new Set(exams.map((e) => e.exam_type).filter(Boolean));
    return Array.from(types);
  }, [exams]);

  // Filter exams
  const filteredExams = useMemo(() => {
    if (!examTypeFilter) return exams;
    return exams.filter((e) => e.exam_type === examTypeFilter);
  }, [exams, examTypeFilter]);

  // Find next upcoming exam
  const nextExam = useMemo(() => {
    const now = new Date();
    const upcoming = exams
      .filter((e) => new Date(e.exam_date || e.date) > now)
      .sort((a, b) => new Date(a.exam_date || a.date) - new Date(b.exam_date || b.date));
    return upcoming[0] || null;
  }, [exams]);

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
          My Exams
        </Typography>

        <Grid container spacing={3}>
          {/* Countdown for next exam */}
          {nextExam && (
            <Grid item xs={12}>
              <ExamCountdown exam={nextExam} />
            </Grid>
          )}

          {/* Filter */}
          <Grid item xs={12}>
            <Card>
              <CardContent>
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
              </CardContent>
            </Card>
          </Grid>

          {/* Exam Schedule */}
          <Grid item xs={12}>
            {filteredExams.length === 0 ? (
              <Alert severity="info">No exams found for the selected filter.</Alert>
            ) : (
              <ExamScheduleView exams={filteredExams} />
            )}
          </Grid>
        </Grid>
      </Box>
    </Layout>
  );
};

export default StudentExamsPage;
