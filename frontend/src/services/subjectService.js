import apiClient from './apiClient';

export async function getSubjects(search = '') {
  const trimmed = search.trim();
  const response = await apiClient.get('/api/v1/subjects', {
    params: trimmed ? { search: trimmed } : {},
  });
  return response.data;
}

export async function getSubject(id) {
  const response = await apiClient.get(`/api/v1/subjects/${id}`);
  return response.data;
}

export async function createSubject(payload) {
  const response = await apiClient.post('/api/v1/subjects', payload);
  return response.data;
}

export async function updateSubject(id, payload) {
  const response = await apiClient.put(`/api/v1/subjects/${id}`, payload);
  return response.data;
}

export async function deleteSubject(id) {
  const response = await apiClient.delete(`/api/v1/subjects/${id}`);
  return response.data;
}

const subjectService = {
  getSubjects,
  getSubject,
  createSubject,
  updateSubject,
  deleteSubject,
};

export default subjectService;

