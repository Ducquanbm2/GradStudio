import { apiClient } from './client.js';

export function listConversationsApi({ status, signal } = {}) {
  const params = new URLSearchParams();
  if (status !== undefined && status !== null && status !== '') {
    params.set('status', status);
  }
  const query = params.toString();
  return apiClient(query ? `/api/conversations?${query}` : '/api/conversations', { signal });
}

export function createConversationApi(payload) {
  return apiClient('/api/conversations', {
    method: 'POST',
    body: payload,
  });
}

export function getConversationDetailApi(conversationId, { signal } = {}) {
  return apiClient(`/api/conversations/${encodeURIComponent(conversationId)}`, { signal });
}

export function sendConversationMessageApi(conversationId, payload) {
  return apiClient(`/api/conversations/${encodeURIComponent(conversationId)}/messages`, {
    method: 'POST',
    body: payload,
  });
}

export function proposeScheduleApi(conversationId, payload) {
  return apiClient(`/api/conversations/${encodeURIComponent(conversationId)}/proposal`, {
    method: 'POST',
    body: payload,
  });
}

export function respondProposalApi(conversationId, payload) {
  return apiClient(`/api/conversations/${encodeURIComponent(conversationId)}/proposal/respond`, {
    method: 'POST',
    body: payload,
  });
}
