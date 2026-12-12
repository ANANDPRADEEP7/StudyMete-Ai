import apiClient from './apiClient';

export async function getNotifications(filters = {}) {
  const params = {};
  if (filters.unread_only) params.unread_only = 1;
  if (filters.type) params.type = filters.type;

  const response = await apiClient.get('/api/v1/notifications', { params });
  return response.data;
}

export async function syncNotifications() {
  const response = await apiClient.post('/api/v1/notifications/sync');
  return response.data;
}

export async function markAsRead(id) {
  const response = await apiClient.patch(`/api/v1/notifications/${id}/read`);
  return response.data;
}

export async function markAllAsRead() {
  const response = await apiClient.patch('/api/v1/notifications/read-all');
  return response.data;
}

export async function deleteNotification(id) {
  const response = await apiClient.delete(`/api/v1/notifications/${id}`);
  return response.data;
}

const notificationService = {
  getNotifications,
  syncNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
};

export default notificationService;

