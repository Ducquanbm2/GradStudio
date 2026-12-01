import { apiClient } from './client.js';

export function getScheduleResourcesApi(date, { signal } = {}) {
  const params = new URLSearchParams({ date: date || '' });
  return apiClient(`/api/schedule/resources?${params.toString()}`, { signal });
}

export function checkScheduleClashApi(payload) {
  return apiClient('/api/schedule/clash-check', {
    method: 'POST',
    body: payload,
  });
}
