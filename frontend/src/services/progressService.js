import apiClient from './apiClient';

export async function getProgress(subjectId = '') {
  const params = {};
  if (subjectId) {
    params.subject_id = subjectId;
  }

  const response = await apiClient.get('/api/v1/progress', { params });
  return response.data;
}

const progressService = {
  getProgress,
};

export default progressService;

