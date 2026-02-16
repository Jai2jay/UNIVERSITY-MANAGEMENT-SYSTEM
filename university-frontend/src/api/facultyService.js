import axiosInstance from './axiosConfig';

const facultyService = {
  getAllFaculty: async (params = {}) => {
    const response = await axiosInstance.get('/faculty/', { params });
    return response.data;
  },

  getFacultyById: async (id) => {
    const response = await axiosInstance.get(`/faculty/${id}/`);
    return response.data;
  },

  createFaculty: async (data) => {
    const response = await axiosInstance.post('/faculty/', data);
    return response.data;
  },

  updateFaculty: async (id, data) => {
    const response = await axiosInstance.put(`/faculty/${id}/`, data);
    return response.data;
  },

  patchFaculty: async (id, data) => {
    const response = await axiosInstance.patch(`/faculty/${id}/`, data);
    return response.data;
  },

  deleteFaculty: async (id) => {
    const response = await axiosInstance.delete(`/faculty/${id}/`);
    return response.data;
  },

  getFacultyCourses: async (id) => {
    const response = await axiosInstance.get(`/faculty/${id}/courses/`);
    return response.data;
  },

  getFacultyTimetable: async (id) => {
    const response = await axiosInstance.get(`/faculty/${id}/timetable/`);
    return response.data;
  },

  getCourseStudents: async (id) => {
    const response = await axiosInstance.get(`/faculty/${id}/students/`);
    return response.data;
  },

  markAttendance: async (id, data) => {
    const response = await axiosInstance.post(`/faculty/${id}/mark-attendance/`, data);
    return response.data;
  },

  getFacultyExams: async (id) => {
    const response = await axiosInstance.get(`/faculty/${id}/exams/`);
    return response.data;
  },

  bulkUploadFaculty: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await axiosInstance.post('/faculty/bulk-upload/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  downloadFacultyTemplate: async () => {
    const response = await axiosInstance.get('/faculty/download-template/', {
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'faculty_template.csv');
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};

export default facultyService;
