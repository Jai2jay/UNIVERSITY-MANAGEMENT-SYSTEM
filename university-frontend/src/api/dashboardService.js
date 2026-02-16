import axiosInstance from './axiosConfig';

const dashboardService = {
  getStudentDashboard: async (studentId) => {
    const response = await axiosInstance.get(`/dashboard/student/${studentId}/`);
    return response.data;
  },

  getFacultyDashboard: async (facultyId) => {
    const response = await axiosInstance.get(`/dashboard/faculty/${facultyId}/`);
    return response.data;
  },

  getAdminDashboard: async () => {
    const response = await axiosInstance.get('/dashboard/admin/');
    return response.data;
  },

  getAttendanceAnalytics: async (params = {}) => {
    const response = await axiosInstance.get('/analytics/attendance/', { params });
    return response.data;
  },

  getCourseAnalytics: async (params = {}) => {
    const response = await axiosInstance.get('/analytics/courses/', { params });
    return response.data;
  },

  getDepartmentAnalytics: async (params = {}) => {
    const response = await axiosInstance.get('/analytics/departments/', { params });
    return response.data;
  },
};

export default dashboardService;
