import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  CardActions,
  Button,
  CircularProgress,
  Alert,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  TextField,
  InputAdornment,
  IconButton,
} from '@mui/material';
import {
  Add as AddIcon,
  Search as SearchIcon,
  School as SchoolIcon,
  Close as CloseIcon,
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import Layout from '../../components/common/Layout';
import { useAuth } from '../../context/AuthContext';
import studentService from '../../api/studentService';
import courseService from '../../api/courseService';

const StudentCoursesPage = () => {
  const { user } = useAuth();
  const [enrolledCourses, setEnrolledCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Enrollment modal state
  const [enrollModalOpen, setEnrollModalOpen] = useState(false);
  const [availableCourses, setAvailableCourses] = useState([]);
  const [availableLoading, setAvailableLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [enrolling, setEnrolling] = useState(null);

  const fetchEnrolledCourses = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await studentService.getStudentCourses(user.profile_id);
      setEnrolledCourses(Array.isArray(data) ? data : data?.results || data?.courses || []);
    } catch (err) {
      const message = err.response?.data?.message || 'Failed to load courses';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    if (user?.id) {
      fetchEnrolledCourses();
    }
  }, [user?.id, fetchEnrolledCourses]);

  const handleOpenEnrollModal = async () => {
    setEnrollModalOpen(true);
    setAvailableLoading(true);
    try {
      const data = await courseService.getAllCourses();
      const courses = Array.isArray(data) ? data : data?.results || [];
      // Filter out already enrolled courses
      const enrolledIds = new Set(
        enrolledCourses.map((c) => c.course_id || c.id)
      );
      setAvailableCourses(courses.filter((c) => !enrolledIds.has(c.id)));
    } catch (err) {
      toast.error('Failed to load available courses');
    } finally {
      setAvailableLoading(false);
    }
  };

  const handleEnroll = async (courseId) => {
    try {
      setEnrolling(courseId);
      await studentService.enrollInCourse(user.profile_id, { course_id: courseId });
      toast.success('Successfully enrolled in course');
      setEnrollModalOpen(false);
      setSearchQuery('');
      fetchEnrolledCourses();
    } catch (err) {
      const message = err.response?.data?.message || 'Failed to enroll in course';
      toast.error(message);
    } finally {
      setEnrolling(null);
    }
  };

  const filteredAvailable = availableCourses.filter((course) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      course.course_name?.toLowerCase().includes(q) ||
      course.course_code?.toLowerCase().includes(q)
    );
  });

  const getCourseTypeColor = (type) => {
    switch (type?.toLowerCase()) {
      case 'theory':
        return 'primary';
      case 'lab':
      case 'practical':
        return 'secondary';
      case 'elective':
        return 'warning';
      default:
        return 'default';
    }
  };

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
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
          <Typography variant="h4" fontWeight="bold">
            My Courses
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleOpenEnrollModal}
          >
            Enroll in Course
          </Button>
        </Box>

        {enrolledCourses.length === 0 ? (
          <Alert severity="info">
            You are not enrolled in any courses yet. Click "Enroll in Course" to get started.
          </Alert>
        ) : (
          <Grid container spacing={3}>
            {enrolledCourses.map((course) => (
              <Grid item xs={12} sm={6} md={4} key={course.course_id || course.id}>
                <Card
                  sx={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    transition: 'transform 0.2s, box-shadow 0.2s',
                    '&:hover': {
                      transform: 'translateY(-4px)',
                      boxShadow: 4,
                    },
                  }}
                >
                  <CardContent sx={{ flexGrow: 1 }}>
                    <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={1}>
                      <Typography variant="overline" color="primary">
                        {course.course_code}
                      </Typography>
                      {course.type && (
                        <Chip
                          label={course.type}
                          size="small"
                          color={getCourseTypeColor(course.type)}
                        />
                      )}
                    </Box>
                    <Typography variant="h6" gutterBottom>
                      {course.course_name}
                    </Typography>
                    <Box display="flex" gap={1} flexWrap="wrap" mt={1}>
                      <Chip
                        icon={<SchoolIcon />}
                        label={`${course.credits || 0} Credits`}
                        size="small"
                        variant="outlined"
                      />
                    </Box>
                  </CardContent>
                  <CardActions sx={{ px: 2, pb: 2 }}>
                    <Typography variant="body2" color="text.secondary">
                      Faculty: {course.faculty_name || course.faculty?.name || '—'}
                    </Typography>
                  </CardActions>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}

        {/* Enrollment Modal */}
        <Dialog
          open={enrollModalOpen}
          onClose={() => {
            setEnrollModalOpen(false);
            setSearchQuery('');
          }}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            Enroll in a Course
            <IconButton
              onClick={() => {
                setEnrollModalOpen(false);
                setSearchQuery('');
              }}
              size="small"
            >
              <CloseIcon />
            </IconButton>
          </DialogTitle>
          <DialogContent dividers>
            <TextField
              placeholder="Search courses..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              fullWidth
              size="small"
              sx={{ mb: 2 }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                ),
              }}
            />

            {availableLoading ? (
              <Box display="flex" justifyContent="center" py={4}>
                <CircularProgress />
              </Box>
            ) : filteredAvailable.length === 0 ? (
              <Typography color="text.secondary" textAlign="center" py={2}>
                No available courses found.
              </Typography>
            ) : (
              <List>
                {filteredAvailable.map((course) => (
                  <ListItem key={course.id} divider>
                    <ListItemText
                      primary={`${course.course_code} - ${course.course_name}`}
                      secondary={`${course.credits || 0} credits · ${course.type || 'N/A'}`}
                    />
                    <ListItemSecondaryAction>
                      <Button
                        variant="outlined"
                        size="small"
                        onClick={() => handleEnroll(course.id)}
                        disabled={enrolling === course.id}
                      >
                        {enrolling === course.id ? (
                          <CircularProgress size={20} />
                        ) : (
                          'Enroll'
                        )}
                      </Button>
                    </ListItemSecondaryAction>
                  </ListItem>
                ))}
              </List>
            )}
          </DialogContent>
          <DialogActions>
            <Button
              onClick={() => {
                setEnrollModalOpen(false);
                setSearchQuery('');
              }}
            >
              Close
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </Layout>
  );
};

export default StudentCoursesPage;
