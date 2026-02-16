import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  CardActions,
  CircularProgress,
  Alert,
  Chip,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
} from '@mui/material';
import {
  MenuBook as MenuBookIcon,
  People as PeopleIcon,
  Close as CloseIcon,
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import Layout from '../../components/common/Layout';
import DataTable from '../../components/common/DataTable';
import { useAuth } from '../../context/AuthContext';
import facultyService from '../../api/facultyService';

const FacultyCoursesPage = () => {
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Students modal
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [students, setStudents] = useState([]);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await facultyService.getFacultyCourses(user.profile_id);
        setCourses(Array.isArray(data) ? data : data?.results || data?.courses || []);
      } catch (err) {
        const message = err.response?.data?.message || 'Failed to load courses';
        setError(message);
        toast.error(message);
      } finally {
        setLoading(false);
      }
    };

    if (user?.id) {
      fetchCourses();
    }
  }, [user?.id]);

  const handleViewStudents = async (course) => {
    setSelectedCourse(course);
    setDialogOpen(true);
    setStudentsLoading(true);
    try {
      const data = await facultyService.getCourseStudents(user.profile_id);
      const allStudents = Array.isArray(data) ? data : data?.results || data?.students || [];
      // Filter students for the selected course
      const courseStudents = allStudents.filter(
        (s) =>
          s.course_allocation_id === course.id ||
          s.course_id === course.course_id ||
          s.course_code === course.course_code
      );
      setStudents(courseStudents.length > 0 ? courseStudents : allStudents);
    } catch (err) {
      toast.error('Failed to load students');
      setStudents([]);
    } finally {
      setStudentsLoading(false);
    }
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setSelectedCourse(null);
    setStudents([]);
  };

  const studentColumns = [
    { field: 'student_id', headerName: 'Student ID', width: 130 },
    { field: 'first_name', headerName: 'First Name', width: 140 },
    { field: 'last_name', headerName: 'Last Name', width: 140 },
    { field: 'email', headerName: 'Email', width: 200 },
    { field: 'year', headerName: 'Year', width: 80 },
    { field: 'section', headerName: 'Section', width: 100 },
  ];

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
          My Courses
        </Typography>

        {courses.length === 0 ? (
          <Alert severity="info">No courses assigned yet.</Alert>
        ) : (
          <Grid container spacing={3}>
            {courses.map((course, idx) => (
              <Grid item xs={12} sm={6} md={4} key={course.id || idx}>
                <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                  <CardContent sx={{ flexGrow: 1 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
                      <MenuBookIcon sx={{ mr: 1, color: 'primary.main' }} />
                      <Typography variant="h6" fontWeight="bold">
                        {course.course_name || course.name}
                      </Typography>
                    </Box>
                    <Typography variant="body2" color="text.secondary" gutterBottom>
                      {course.course_code || course.code}
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1.5 }}>
                      {course.section && (
                        <Chip label={`Section: ${course.section}`} size="small" />
                      )}
                      {course.year && (
                        <Chip label={`Year: ${course.year}`} size="small" color="primary" variant="outlined" />
                      )}
                      {course.academic_year && (
                        <Chip label={course.academic_year} size="small" variant="outlined" />
                      )}
                      {course.semester && (
                        <Chip label={`Sem: ${course.semester}`} size="small" variant="outlined" />
                      )}
                      {course.course_type && (
                        <Chip
                          label={course.course_type}
                          size="small"
                          color={course.course_type === 'Lab' ? 'secondary' : 'default'}
                        />
                      )}
                    </Box>
                    {course.student_count !== undefined && (
                      <Box sx={{ display: 'flex', alignItems: 'center', mt: 1.5 }}>
                        <PeopleIcon sx={{ fontSize: 18, mr: 0.5, color: 'text.secondary' }} />
                        <Typography variant="body2" color="text.secondary">
                          {course.student_count} student{course.student_count !== 1 ? 's' : ''}
                        </Typography>
                      </Box>
                    )}
                  </CardContent>
                  <CardActions sx={{ px: 2, pb: 2 }}>
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<PeopleIcon />}
                      onClick={() => handleViewStudents(course)}
                    >
                      View Students
                    </Button>
                  </CardActions>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}

        {/* Students Dialog */}
        <Dialog open={dialogOpen} onClose={handleCloseDialog} maxWidth="md" fullWidth>
          <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography variant="h6">
              Students — {selectedCourse?.course_name || selectedCourse?.name || ''}
            </Typography>
            <IconButton onClick={handleCloseDialog} size="small">
              <CloseIcon />
            </IconButton>
          </DialogTitle>
          <DialogContent dividers>
            {studentsLoading ? (
              <Box display="flex" justifyContent="center" py={4}>
                <CircularProgress />
              </Box>
            ) : students.length === 0 ? (
              <Alert severity="info">No students enrolled in this course.</Alert>
            ) : (
              <DataTable
                columns={studentColumns}
                data={students}
                searchable
                searchFields={['student_id', 'first_name', 'last_name', 'email']}
                dense
              />
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCloseDialog}>Close</Button>
          </DialogActions>
        </Dialog>
      </Box>
    </Layout>
  );
};

export default FacultyCoursesPage;
