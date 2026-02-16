import axiosInstance from './axiosConfig';

const examService = {
  getAllExams: async (params = {}) => {
    const response = await axiosInstance.get('/exams/', { params });
    return response.data;
  },

  getExamById: async (id) => {
    const response = await axiosInstance.get(`/exams/${id}/`);
    return response.data;
  },

  createExam: async (data) => {
    const response = await axiosInstance.post('/exams/', data);
    return response.data;
  },

  updateExam: async (id, data) => {
    const response = await axiosInstance.put(`/exams/${id}/`, data);
    return response.data;
  },

  deleteExam: async (id) => {
    const response = await axiosInstance.delete(`/exams/${id}/`);
    return response.data;
  },

  generateSchedule: async (data) => {
    const response = await axiosInstance.post('/exams/generate-schedule/', data);
    return response.data;
  },

  getStudentExams: async (studentId) => {
    const response = await axiosInstance.get(`/exams/student/${studentId}/`);
    return response.data;
  },

  getFacultyExams: async (facultyId) => {
    const response = await axiosInstance.get(`/exams/faculty/${facultyId}/`);
    return response.data;
  },

  checkConflicts: async (data) => {
    const response = await axiosInstance.post('/exams/check-conflicts/', data);
    return response.data;
  },

  downloadPdf: async (params = {}) => {
    const response = await axiosInstance.get('/exams/download/pdf/', {
      params,
      responseType: 'blob',
    });
    return response.data;
  },

  // Exam Supervisions
  getAllSupervisions: async (params = {}) => {
    const response = await axiosInstance.get('/exam-supervisions/', { params });
    return response.data;
  },

  createSupervision: async (data) => {
    const response = await axiosInstance.post('/exam-supervisions/', data);
    return response.data;
  },

  deleteSupervision: async (id) => {
    const response = await axiosInstance.delete(`/exam-supervisions/${id}/`);
    return response.data;
  },
};

export default examService;
