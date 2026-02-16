import React, { createContext, useState, useEffect, useContext } from 'react';
import authService from '../api/authService';
import { toast } from 'react-toastify';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [userType, setUserType] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    const storedUserType = localStorage.getItem('userType');
    const accessToken = localStorage.getItem('accessToken');

    if (storedUser && storedUserType && accessToken) {
      try {
        setUser(JSON.parse(storedUser));
        setUserType(storedUserType);
        setIsAuthenticated(true);
      } catch {
        localStorage.clear();
      }
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    try {
      const response = await authService.login(email, password);
      if (response.success) {
        setUser(response.user);
        setUserType(response.user_type);
        setIsAuthenticated(true);
        toast.success('Login successful!');
        return { success: true, userType: response.user_type };
      }
      return { success: false };
    } catch (error) {
      return { success: false };
    }
  };

  const logout = async () => {
    try {
      await authService.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setUser(null);
      setUserType(null);
      setIsAuthenticated(false);
      toast.info('Logged out successfully');
    }
  };

  const register = async (userData, type) => {
    try {
      switch (type) {
        case 'student':
          await authService.registerStudent(userData);
          break;
        case 'faculty':
          await authService.registerFaculty(userData);
          break;
        case 'admin':
          await authService.registerAdmin(userData);
          break;
        default:
          throw new Error('Invalid user type');
      }
      toast.success('Registration successful! Please login.');
      return { success: true };
    } catch (error) {
      return { success: false };
    }
  };

  const updateUser = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('user', JSON.stringify(updatedUser));
  };

  return (
    <AuthContext.Provider
      value={{ user, userType, isAuthenticated, loading, login, logout, register, updateUser }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
