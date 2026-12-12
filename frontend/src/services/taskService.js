import apiClient from './apiClient';

export async function getTasks(filters = {}) {
  const params = {};

  if (filters.search?.trim()) params.search = filters.search.trim();
  if (filters.subject_id) params.subject_id = filters.subject_id;
  if (filters.status) params.status = filters.status;
  if (filters.priority) params.priority = filters.priority;
  if (filters.due) params.due = filters.due;

  const response = await apiClient.get('/api/v1/tasks', { params });
  return response.data;
}

export async function getTask(id) {
  const response = await apiClient.get(`/api/v1/tasks/${id}`);
  return response.data;
}

export async function createTask(payload) {
  const response = await apiClient.post('/api/v1/tasks', payload);
  return response.data;
}

export async function updateTask(id, payload) {
  const response = await apiClient.put(`/api/v1/tasks/${id}`, payload);
  return response.data;
}

export async function updateTaskStatus(id, status) {
  const response = await apiClient.patch(`/api/v1/tasks/${id}/status`, { status });
  return response.data;
}

export async function deleteTask(id) {
  const response = await apiClient.delete(`/api/v1/tasks/${id}`);
  return response.data;
}

const taskService = {
  getTasks,
  getTask,
  createTask,
  updateTask,
  updateTaskStatus,
  deleteTask,
};

export default taskService;

