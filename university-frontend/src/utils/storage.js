export const getUserFromStorage = () => {
  try {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  } catch {
    return null;
  }
};

export const getUserType = () => localStorage.getItem('userType') || null;

export const getAccessToken = () => localStorage.getItem('accessToken') || null;

export const getRefreshToken = () => localStorage.getItem('refreshToken') || null;

export const clearStorage = () => {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('user');
  localStorage.removeItem('userType');
};
