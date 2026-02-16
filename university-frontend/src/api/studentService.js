import axiosInstance from './axiosConfig';

const studentService = {
  getAllStudents: async (params = {}) => {
    const response = await axiosInstance.get('/students/', { params });
    return response.data;
  },

  getStudentById: async (id) => {
    const response = await axiosInstance.get(`/students/${id}/`);
    return response.data;
  },

  createStudent: async (data) => {
    const response = await axiosInstance.post('/students/', data);
    return response.data;
  },

  updateStudent: async (id, data) => {
    const response = await axiosInstance.put(`/students/${id}/`, data);
    return response.data;
  },

  patchStudent: async (id, data) => {
    const response = await axiosInstance.patch(`/students/${id}/`, data);
    return response.data;
  },

  deleteStudent: async (id) => {
    const response = await axiosInstance.delete(`/students/${id}/`);
    return response.data;
  },

  getStudentTimetable: async (id) => {
    const response = await axiosInstance.get(`/students/${id}/timetable/`);
    return response.data;
  },

  getStudentAttendance: async (id, params = {}) => {
    const response = await axiosInstance.get(`/students/${id}/attendance/`, { params });
    return response.data;
  },

  getStudentAttendanceSummary: async (id) => {
    const response = await axiosInstance.get(`/students/${id}/attendance/summary/`);
    return response.data;
  },

  getStudentCourses: async (id) => {
    const response = await axiosInstance.get(`/students/${id}/courses/`);
    return response.data;
  },

  enrollInCourse: async (id, courseData) => {
    const response = await axiosInstance.post(`/students/${id}/enroll/`, courseData);
    return response.data;
  },

  getStudentExams: async (id) => {
    const response = await axiosInstance.get(`/students/${id}/exams/`);
    return response.data;
  },

  getStudentNotifications: async (id) => {
    const response = await axiosInstance.get(`/students/${id}/notifications/`);
    return response.data;
  },

  bulkUploadStudents: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await axiosInstance.post('/students/bulk-upload/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  downloadStudentTemplate: async () => {
    const response = await axiosInstance.get('/students/download-template/', {
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'students_template.csv');
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};

export default studentService;
