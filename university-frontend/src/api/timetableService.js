import axiosInstance from './axiosConfig';

const timetableService = {
  // Rooms
  getAllRooms: async (params = {}) => {
    const response = await axiosInstance.get('/rooms/', { params });
    return response.data;
  },

  getRoomById: async (id) => {
    const response = await axiosInstance.get(`/rooms/${id}/`);
    return response.data;
  },

  createRoom: async (data) => {
    const response = await axiosInstance.post('/rooms/', data);
    return response.data;
  },

  updateRoom: async (id, data) => {
    const response = await axiosInstance.put(`/rooms/${id}/`, data);
    return response.data;
  },

  deleteRoom: async (id) => {
    const response = await axiosInstance.delete(`/rooms/${id}/`);
    return response.data;
  },

  getAvailableRooms: async (params = {}) => {
    const response = await axiosInstance.get('/rooms/available/', { params });
    return response.data;
  },

  // Timetables
  getAllTimetables: async (params = {}) => {
    const response = await axiosInstance.get('/timetables/', { params });
    return response.data;
  },

  getTimetableById: async (id) => {
    const response = await axiosInstance.get(`/timetables/${id}/`);
    return response.data;
  },

  createTimetable: async (data) => {
    const response = await axiosInstance.post('/timetables/', data);
    return response.data;
  },

  updateTimetable: async (id, data) => {
    const response = await axiosInstance.put(`/timetables/${id}/`, data);
    return response.data;
  },

  deleteTimetable: async (id) => {
    const response = await axiosInstance.delete(`/timetables/${id}/`);
    return response.data;
  },

  generateTimetable: async (data) => {
    const response = await axiosInstance.post('/timetables/generate/', data);
    return response.data;
  },

  getStudentTimetable: async (studentId) => {
    const response = await axiosInstance.get(`/timetables/student/${studentId}/`);
    return response.data;
  },

  getFacultyTimetable: async (facultyId) => {
    const response = await axiosInstance.get(`/timetables/faculty/${facultyId}/`);
    return response.data;
  },

  getRoomTimetable: async (roomId) => {
    const response = await axiosInstance.get(`/timetables/room/${roomId}/`);
    return response.data;
  },

  checkConflicts: async (data) => {
    const response = await axiosInstance.post('/timetables/check-conflicts/', data);
    return response.data;
  },

  downloadPdf: async (params = {}) => {
    const response = await axiosInstance.get('/timetables/download/pdf/', {
      params,
      responseType: 'blob',
    });
    return response.data;
  },
};

export default timetableService;
