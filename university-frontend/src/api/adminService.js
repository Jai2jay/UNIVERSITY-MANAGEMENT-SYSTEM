import axiosInstance from './axiosConfig';

const adminService = {
  getAllAdmins: async (params = {}) => {
    const response = await axiosInstance.get('/admins/', { params });
    return response.data;
  },

  getAdminById: async (id) => {
    const response = await axiosInstance.get(`/admins/${id}/`);
    return response.data;
  },

  createAdmin: async (data) => {
    const response = await axiosInstance.post('/admins/', data);
    return response.data;
  },

  updateAdmin: async (id, data) => {
    const response = await axiosInstance.put(`/admins/${id}/`, data);
    return response.data;
  },

  patchAdmin: async (id, data) => {
    const response = await axiosInstance.patch(`/admins/${id}/`, data);
    return response.data;
  },

  deleteAdmin: async (id) => {
    const response = await axiosInstance.delete(`/admins/${id}/`);
    return response.data;
  },
};

export default adminService;
