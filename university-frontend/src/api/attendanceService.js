import axiosInstance from './axiosConfig';

const attendanceService = {
  getAllAttendance: async (params = {}) => {
    const response = await axiosInstance.get('/attendance/', { params });
    return response.data;
  },

  getAttendanceById: async (id) => {
    const response = await axiosInstance.get(`/attendance/${id}/`);
    return response.data;
  },

  createAttendance: async (data) => {
    const response = await axiosInstance.post('/attendance/', data);
    return response.data;
  },

  updateAttendance: async (id, data) => {
    const response = await axiosInstance.put(`/attendance/${id}/`, data);
    return response.data;
  },

  deleteAttendance: async (id) => {
    const response = await axiosInstance.delete(`/attendance/${id}/`);
    return response.data;
  },

  markAttendance: async (data) => {
    const response = await axiosInstance.post('/attendance/mark/', data);
    return response.data;
  },

  bulkMark: async (data) => {
    const response = await axiosInstance.post('/attendance/bulk-mark/', data);
    return response.data;
  },

  getStudentAttendance: async (studentId, params = {}) => {
    const response = await axiosInstance.get(`/attendance/student/${studentId}/`, { params });
    return response.data;
  },

  getCourseAttendance: async (courseId, params = {}) => {
    const response = await axiosInstance.get(`/attendance/course/${courseId}/`, { params });
    return response.data;
  },

  getAttendanceSummary: async (studentId) => {
    const response = await axiosInstance.get(`/attendance/summary/${studentId}/`);
    return response.data;
  },

  getAttendanceReport: async (params = {}) => {
    const response = await axiosInstance.get('/attendance/report/', { params });
    return response.data;
  },
};

export default attendanceService;
