import apiClient from './apiClient';

export async function getPlans() {
  const response = await apiClient.get('/api/v1/study-plans');
  return response.data;
}

export async function getPlan(id) {
  const response = await apiClient.get(`/api/v1/study-plans/${id}`);
  return response.data;
}

export async function generatePlan(payload) {
  const response = await apiClient.post('/api/v1/study-plans/generate', payload, {
    timeout: 65000,
  });
  return response.data;
}

export async function savePlan(plan) {
  const response = await apiClient.post('/api/v1/study-plans', plan);
  return response.data;
}

export async function deletePlan(id) {
  const response = await apiClient.delete(`/api/v1/study-plans/${id}`);
  return response.data;
}

const studyPlanService = {
  getPlans,
  getPlan,
  generatePlan,
  savePlan,
  deletePlan,
};

export default studyPlanService;

