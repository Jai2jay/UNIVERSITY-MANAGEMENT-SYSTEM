import axiosInstance from './axiosConfig';

const authService = {
  registerStudent: async (data) => {
    const response = await axiosInstance.post('/auth/register/student/', data);
    return response.data;
  },

  registerFaculty: async (data) => {
    const response = await axiosInstance.post('/auth/register/faculty/', data);
    return response.data;
  },

  registerAdmin: async (data) => {
    const response = await axiosInstance.post('/auth/register/admin/', data);
    return response.data;
  },

  login: async (email, password) => {
    const response = await axiosInstance.post('/auth/login/', { email, password });
    if (response.data.success) {
      localStorage.setItem('accessToken', response.data.tokens.access);
      localStorage.setItem('refreshToken', response.data.tokens.refresh);
      localStorage.setItem('user', JSON.stringify(response.data.user));
      localStorage.setItem('userType', response.data.user_type);
    }
    return response.data;
  },

  logout: async () => {
    try {
      await axiosInstance.post('/auth/logout/');
    } finally {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
      localStorage.removeItem('userType');
    }
  },

  getCurrentUser: async () => {
    const response = await axiosInstance.get('/auth/me/');
    return response.data;
  },

  changePassword: async (oldPassword, newPassword, confirmPassword) => {
    const response = await axiosInstance.post('/auth/change-password/', {
      old_password: oldPassword,
      new_password: newPassword,
      confirm_password: confirmPassword,
    });
    return response.data;
  },

  forgotPassword: async (email) => {
    const response = await axiosInstance.post('/auth/forgot-password/', { email });
    return response.data;
  },

  resetPassword: async (token, newPassword, confirmPassword) => {
    const response = await axiosInstance.post('/auth/reset-password/', {
      token,
      new_password: newPassword,
      confirm_password: confirmPassword,
    });
    return response.data;
  },
};

export default authService;
