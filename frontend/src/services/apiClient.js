import axios from 'axios';
import { clearAuthToken, getAuthToken } from './authStorage';

const timeout = Number(import.meta.env.VITE_API_TIMEOUT) || 15000;
let onUnauthorizedCallback = null;

export function setUnauthorizedHandler(handler) {
  onUnauthorizedCallback = handler;
}

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '',
  timeout,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = getAuthToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status ?? null;
    const requestUrl = error.config?.url || '';

    if (
      status === 401 &&
      !requestUrl.includes('/auth/login') &&
      !requestUrl.includes('/auth/register')
    ) {
      clearAuthToken();
      if (onUnauthorizedCallback) {
        onUnauthorizedCallback();
      }
    }

    const responseData = error.response?.data;
    const normalizedError = new Error(
      responseData?.message || error.message || 'An unexpected network error occurred.'
    );

    normalizedError.status = status;
    normalizedError.errors = responseData?.errors ?? null;
    normalizedError.original = error;

    return Promise.reject(normalizedError);
  }
);

export default apiClient;
