import axiosInstance from './axiosConfig';

const notificationService = {
  getAllNotifications: async (params = {}) => {
    const response = await axiosInstance.get('/notifications/', { params });
    return response.data;
  },

  getNotificationById: async (id) => {
    const response = await axiosInstance.get(`/notifications/${id}/`);
    return response.data;
  },

  createNotification: async (data) => {
    const response = await axiosInstance.post('/notifications/', data);
    return response.data;
  },

  sendNotification: async (data) => {
    const response = await axiosInstance.post('/notifications/send/', data);
    return response.data;
  },

  getUserNotifications: async (userId) => {
    const response = await axiosInstance.get(`/notifications/user/${userId}/`);
    return response.data;
  },

  markAsRead: async (id) => {
    const response = await axiosInstance.patch(`/notifications/${id}/mark-read/`);
    return response.data;
  },

  deleteNotification: async (id) => {
    const response = await axiosInstance.delete(`/notifications/${id}/`);
    return response.data;
  },
};

export default notificationService;
