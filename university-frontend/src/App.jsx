import React, { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { NotificationProvider } from './context/NotificationContext';
import ErrorBoundary from './components/common/ErrorBoundary';
import ProtectedRoute from './components/common/ProtectedRoute';
import Loader from './components/common/Loader';

// Lazy-loaded Auth Pages
const LoginPage = lazy(() => import('./pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('./pages/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('./pages/auth/ResetPasswordPage'));

// Lazy-loaded Student Pages
const StudentDashboardPage = lazy(() => import('./pages/student/StudentDashboardPage'));
const StudentProfilePage = lazy(() => import('./pages/student/StudentProfilePage'));
const StudentTimetablePage = lazy(() => import('./pages/student/StudentTimetablePage'));
const StudentAttendancePage = lazy(() => import('./pages/student/StudentAttendancePage'));
const StudentCoursesPage = lazy(() => import('./pages/student/StudentCoursesPage'));
const StudentExamsPage = lazy(() => import('./pages/student/StudentExamsPage'));
const StudentNotificationsPage = lazy(() => import('./pages/student/StudentNotificationsPage'));

// Lazy-loaded Faculty Pages
const FacultyDashboardPage = lazy(() => import('./pages/faculty/FacultyDashboardPage'));
const FacultyProfilePage = lazy(() => import('./pages/faculty/FacultyProfilePage'));
const FacultyTimetablePage = lazy(() => import('./pages/faculty/FacultyTimetablePage'));
const FacultyCoursesPage = lazy(() => import('./pages/faculty/FacultyCoursesPage'));
const MarkAttendancePage = lazy(() => import('./pages/faculty/MarkAttendancePage'));
const ViewStudentsPage = lazy(() => import('./pages/faculty/ViewStudentsPage'));
const FacultyExamsPage = lazy(() => import('./pages/faculty/FacultyExamsPage'));

// Lazy-loaded Admin Pages
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));
const ManageStudentsPage = lazy(() => import('./pages/admin/ManageStudentsPage'));
const ManageFacultyPage = lazy(() => import('./pages/admin/ManageFacultyPage'));
const ManageDepartmentsPage = lazy(() => import('./pages/admin/ManageDepartmentsPage'));
const ManageCoursesPage = lazy(() => import('./pages/admin/ManageCoursesPage'));
const CourseAllocationPage = lazy(() => import('./pages/admin/CourseAllocationPage'));
const ManageRoomsPage = lazy(() => import('./pages/admin/ManageRoomsPage'));
const TimetableGenerationPage = lazy(() => import('./pages/admin/TimetableGenerationPage'));
const ExamSchedulingPage = lazy(() => import('./pages/admin/ExamSchedulingPage'));
const AnalyticsPage = lazy(() => import('./pages/admin/AnalyticsPage'));
const BulkUploadPage = lazy(() => import('./pages/admin/BulkUploadPage'));

// Lazy-loaded Other Pages
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));
const UnauthorizedPage = lazy(() => import('./pages/UnauthorizedPage'));

function App() {
  return (
    <ThemeProvider>
      <Router>
        <AuthProvider>
          <NotificationProvider>
            <ErrorBoundary>
              <ToastContainer
                position="top-right"
                autoClose={3000}
                hideProgressBar={false}
                newestOnTop
                closeOnClick
                rtl={false}
                pauseOnFocusLoss
                draggable
                pauseOnHover
              />

              <Suspense fallback={<Loader message="Loading page..." />}>
                <Routes>
                  {/* Public Routes */}
                  <Route path="/" element={<Navigate to="/login" replace />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                  <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
                  <Route path="/unauthorized" element={<UnauthorizedPage />} />

                  {/* Student Routes */}
                  <Route path="/student/dashboard" element={<ProtectedRoute allowedRoles={['student']}><StudentDashboardPage /></ProtectedRoute>} />
                  <Route path="/student/profile" element={<ProtectedRoute allowedRoles={['student']}><StudentProfilePage /></ProtectedRoute>} />
                  <Route path="/student/timetable" element={<ProtectedRoute allowedRoles={['student']}><StudentTimetablePage /></ProtectedRoute>} />
                  <Route path="/student/attendance" element={<ProtectedRoute allowedRoles={['student']}><StudentAttendancePage /></ProtectedRoute>} />
                  <Route path="/student/courses" element={<ProtectedRoute allowedRoles={['student']}><StudentCoursesPage /></ProtectedRoute>} />
                  <Route path="/student/exams" element={<ProtectedRoute allowedRoles={['student']}><StudentExamsPage /></ProtectedRoute>} />
                  <Route path="/student/notifications" element={<ProtectedRoute allowedRoles={['student']}><StudentNotificationsPage /></ProtectedRoute>} />

                  {/* Faculty Routes */}
                  <Route path="/faculty/dashboard" element={<ProtectedRoute allowedRoles={['faculty']}><FacultyDashboardPage /></ProtectedRoute>} />
                  <Route path="/faculty/profile" element={<ProtectedRoute allowedRoles={['faculty']}><FacultyProfilePage /></ProtectedRoute>} />
                  <Route path="/faculty/timetable" element={<ProtectedRoute allowedRoles={['faculty']}><FacultyTimetablePage /></ProtectedRoute>} />
                  <Route path="/faculty/courses" element={<ProtectedRoute allowedRoles={['faculty']}><FacultyCoursesPage /></ProtectedRoute>} />
                  <Route path="/faculty/mark-attendance" element={<ProtectedRoute allowedRoles={['faculty']}><MarkAttendancePage /></ProtectedRoute>} />
                  <Route path="/faculty/students" element={<ProtectedRoute allowedRoles={['faculty']}><ViewStudentsPage /></ProtectedRoute>} />
                  <Route path="/faculty/exams" element={<ProtectedRoute allowedRoles={['faculty']}><FacultyExamsPage /></ProtectedRoute>} />

                  {/* Admin Routes */}
                  <Route path="/admin/dashboard" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboardPage /></ProtectedRoute>} />
                  <Route path="/admin/students" element={<ProtectedRoute allowedRoles={['admin']}><ManageStudentsPage /></ProtectedRoute>} />
                  <Route path="/admin/faculty" element={<ProtectedRoute allowedRoles={['admin']}><ManageFacultyPage /></ProtectedRoute>} />
                  <Route path="/admin/departments" element={<ProtectedRoute allowedRoles={['admin']}><ManageDepartmentsPage /></ProtectedRoute>} />
                  <Route path="/admin/courses" element={<ProtectedRoute allowedRoles={['admin']}><ManageCoursesPage /></ProtectedRoute>} />
                  <Route path="/admin/course-allocation" element={<ProtectedRoute allowedRoles={['admin']}><CourseAllocationPage /></ProtectedRoute>} />
                  <Route path="/admin/rooms" element={<ProtectedRoute allowedRoles={['admin']}><ManageRoomsPage /></ProtectedRoute>} />
                  <Route path="/admin/timetable" element={<ProtectedRoute allowedRoles={['admin']}><TimetableGenerationPage /></ProtectedRoute>} />
                  <Route path="/admin/exam-scheduling" element={<ProtectedRoute allowedRoles={['admin']}><ExamSchedulingPage /></ProtectedRoute>} />
                  <Route path="/admin/analytics" element={<ProtectedRoute allowedRoles={['admin']}><AnalyticsPage /></ProtectedRoute>} />
                  <Route path="/admin/bulk-upload" element={<ProtectedRoute allowedRoles={['admin']}><BulkUploadPage /></ProtectedRoute>} />

                  {/* 404 Route */}
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Suspense>
            </ErrorBoundary>
          </NotificationProvider>
        </AuthProvider>
      </Router>
    </ThemeProvider>
  );
}

export default App;
