import apiClient from './apiClient';

/**
 * Fetch the Sanctum CSRF cookie before stateful cookie-based auth requests.
 */
export async function getCsrfCookie() {
  await apiClient.get('/sanctum/csrf-cookie');
}

/**
 * Fetch the welcome payload from Laravel GET /api/hello.
 */
export async function getWelcome() {
  const response = await apiClient.get('/api/hello');
  return response.data;
}

/**
 * Fetch live application and database health from Laravel GET /api/v1/health.
 */
export async function getHealth() {
  const response = await apiClient.get('/api/v1/health');
  return response.data;
}

const systemService = {
  getCsrfCookie,
  getWelcome,
  getHealth,
};

export default systemService;

