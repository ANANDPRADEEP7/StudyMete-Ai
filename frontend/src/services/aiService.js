import apiClient from './apiClient';

const AI_TIMEOUT = 65000;

// 1. AI Study Assistant Chatbot
export async function getConversations() {
  const res = await apiClient.get('/api/v1/ai/assistant/conversations');
  return res.data;
}

export async function getConversation(id) {
  const res = await apiClient.get(`/api/v1/ai/assistant/conversations/${id}`);
  return res.data;
}

export async function sendChatMessage(payload) {
  const res = await apiClient.post('/api/v1/ai/assistant/chat', payload, {
    timeout: AI_TIMEOUT,
  });
  return res.data;
}

export async function deleteConversation(id) {
  const res = await apiClient.delete(`/api/v1/ai/assistant/conversations/${id}`);
  return res.data;
}

// 2. Smart Study Recommendations
export async function getRecommendations() {
  const res = await apiClient.get('/api/v1/ai/recommendations');
  return res.data;
}

export async function generateRecommendations() {
  const res = await apiClient.post('/api/v1/ai/recommendations/generate', {}, {
    timeout: AI_TIMEOUT,
  });
  return res.data;
}

export async function deleteRecommendation(id) {
  const res = await apiClient.delete(`/api/v1/ai/recommendations/${id}`);
  return res.data;
}

// 3. AI Quiz Generator
export async function getQuizzes() {
  const res = await apiClient.get('/api/v1/ai/quizzes');
  return res.data;
}

export async function generateQuiz(payload) {
  const res = await apiClient.post('/api/v1/ai/quizzes/generate', payload, {
    timeout: AI_TIMEOUT,
  });
  return res.data;
}

export async function getQuiz(id) {
  const res = await apiClient.get(`/api/v1/ai/quizzes/${id}`);
  return res.data;
}

export async function submitQuiz(id, answers) {
  const res = await apiClient.post(`/api/v1/ai/quizzes/${id}/submit`, { answers });
  return res.data;
}

export async function deleteQuiz(id) {
  const res = await apiClient.delete(`/api/v1/ai/quizzes/${id}`);
  return res.data;
}

// 4. AI Notes Summarizer
export async function getSummaries() {
  const res = await apiClient.get('/api/v1/ai/summaries');
  return res.data;
}

export async function summarizeNotes(payload) {
  const res = await apiClient.post('/api/v1/ai/summaries/generate', payload, {
    timeout: AI_TIMEOUT,
  });
  return res.data;
}

export async function deleteSummary(id) {
  const res = await apiClient.delete(`/api/v1/ai/summaries/${id}`);
  return res.data;
}

const aiService = {
  getConversations,
  getConversation,
  sendChatMessage,
  deleteConversation,
  getRecommendations,
  generateRecommendations,
  deleteRecommendation,
  getQuizzes,
  generateQuiz,
  getQuiz,
  submitQuiz,
  deleteQuiz,
  getSummaries,
  summarizeNotes,
  deleteSummary,
};

export default aiService;

