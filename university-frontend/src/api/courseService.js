import axiosInstance from './axiosConfig';

const courseService = {
  getAllCourses: async (params = {}) => {
    const response = await axiosInstance.get('/courses/', { params });
    return response.data;
  },

  getCourseById: async (id) => {
    const response = await axiosInstance.get(`/courses/${id}/`);
    return response.data;
  },

  createCourse: async (data) => {
    const response = await axiosInstance.post('/courses/', data);
    return response.data;
  },

  updateCourse: async (id, data) => {
    const response = await axiosInstance.put(`/courses/${id}/`, data);
    return response.data;
  },

  patchCourse: async (id, data) => {
    const response = await axiosInstance.patch(`/courses/${id}/`, data);
    return response.data;
  },

  deleteCourse: async (id) => {
    const response = await axiosInstance.delete(`/courses/${id}/`);
    return response.data;
  },

  getCourseStudents: async (id) => {
    const response = await axiosInstance.get(`/courses/${id}/students/`);
    return response.data;
  },

  getCourseFaculty: async (id) => {
    const response = await axiosInstance.get(`/courses/${id}/faculty/`);
    return response.data;
  },

  searchCourses: async (params = {}) => {
    const response = await axiosInstance.get('/courses/search/', { params });
    return response.data;
  },

  // Course Allocations
  getAllAllocations: async (params = {}) => {
    const response = await axiosInstance.get('/course-allocations/', { params });
    return response.data;
  },

  getAllocationById: async (id) => {
    const response = await axiosInstance.get(`/course-allocations/${id}/`);
    return response.data;
  },

  createAllocation: async (data) => {
    const response = await axiosInstance.post('/course-allocations/', data);
    return response.data;
  },

  updateAllocation: async (id, data) => {
    const response = await axiosInstance.put(`/course-allocations/${id}/`, data);
    return response.data;
  },

  deleteAllocation: async (id) => {
    const response = await axiosInstance.delete(`/course-allocations/${id}/`);
    return response.data;
  },

  bulkAllocate: async (data) => {
    const response = await axiosInstance.post('/course-allocations/bulk-allocate/', data);
    return response.data;
  },

  // Enrollments
  getAllEnrollments: async (params = {}) => {
    const response = await axiosInstance.get('/enrollments/', { params });
    return response.data;
  },

  createEnrollment: async (data) => {
    const response = await axiosInstance.post('/enrollments/', data);
    return response.data;
  },

  updateEnrollment: async (id, data) => {
    const response = await axiosInstance.put(`/enrollments/${id}/`, data);
    return response.data;
  },

  deleteEnrollment: async (id) => {
    const response = await axiosInstance.delete(`/enrollments/${id}/`);
    return response.data;
  },

  bulkEnroll: async (data) => {
    const response = await axiosInstance.post('/enrollments/bulk-enroll/', data);
    return response.data;
  },

  bulkUploadCourses: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await axiosInstance.post('/courses/bulk-upload/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  downloadCourseTemplate: async () => {
    const response = await axiosInstance.get('/courses/download-template/', {
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'courses_template.csv');
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};

export default courseService;
