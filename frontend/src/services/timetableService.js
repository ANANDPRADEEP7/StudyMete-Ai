import apiClient from './apiClient';

export async function getWeekSessions(weekStart, subjectId = '') {
  const params = { week_start: weekStart };
  if (subjectId) {
    params.subject_id = subjectId;
  }

  const response = await apiClient.get('/api/v1/study-sessions', { params });
  return response.data;
}

export async function getTodaySessions() {
  const response = await apiClient.get('/api/v1/study-sessions/today');
  return response.data;
}

export async function createSession(payload) {
  const response = await apiClient.post('/api/v1/study-sessions', payload);
  return response.data;
}

export async function updateSession(id, payload) {
  const response = await apiClient.put(`/api/v1/study-sessions/${id}`, payload);
  return response.data;
}

export async function deleteSession(id) {
  const response = await apiClient.delete(`/api/v1/study-sessions/${id}`);
  return response.data;
}

const timetableService = {
  getWeekSessions,
  getTodaySessions,
  createSession,
  updateSession,
  deleteSession,
};

export default timetableService;

