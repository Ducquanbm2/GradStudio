import { apiClient } from './client.js';

export function getNotificationsApi({ bookingId, signal } = {}) {
  const params = new URLSearchParams();
  if (bookingId) params.set('bookingId', bookingId);
  const query = params.toString();
  return apiClient(`/api/notifications${query ? `?${query}` : ''}`, { signal });
}
