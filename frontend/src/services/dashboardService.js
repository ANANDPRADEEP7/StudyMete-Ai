import apiClient from './apiClient';

export async function getDashboard() {
  const response = await apiClient.get('/api/v1/dashboard');
  return response.data;
}

const dashboardService = {
  getDashboard,
};

export default dashboardService;

