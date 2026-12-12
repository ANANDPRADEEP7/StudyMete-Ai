import apiClient from './apiClient';

export async function register(payload) {
  const response = await apiClient.post('/api/v1/auth/register', payload);
  return response.data;
}

export async function login(payload) {
  const response = await apiClient.post('/api/v1/auth/login', payload);
  return response.data;
}

export async function logout() {
  const response = await apiClient.post('/api/v1/auth/logout');
  return response.data;
}

export async function getCurrentUser() {
  const response = await apiClient.get('/api/v1/auth/me');
  return response.data;
}

export async function forgotPassword(email) {
  const response = await apiClient.post('/api/v1/auth/forgot-password', { email });
  return response.data;
}

export async function resetPassword(payload) {
  const response = await apiClient.post('/api/v1/auth/reset-password', payload);
  return response.data;
}

export async function updateProfile(payload) {
  const response = await apiClient.put('/api/v1/profile', payload);
  return response.data;
}

export async function updatePassword(payload) {
  const response = await apiClient.put('/api/v1/profile/password', payload);
  return response.data;
}

const authService = {
  register,
  login,
  logout,
  getCurrentUser,
  forgotPassword,
  resetPassword,
  updateProfile,
  updatePassword,
};

export default authService;

