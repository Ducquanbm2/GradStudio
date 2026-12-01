import { apiClient } from './client.js';

export function getPaymentsApi({ bookingId, status, signal } = {}) {
  const params = new URLSearchParams();
  if (bookingId) params.set('bookingId', bookingId);
  if (status) params.set('status', status);
  const query = params.toString();
  return apiClient(`/api/payments${query ? `?${query}` : ''}`, { signal });
}

export function createPaymentApi({ bookingId, type }) {
  return apiClient('/api/payments', {
    method: 'POST',
    body: { bookingId, type },
  });
}

export function getPaymentByIdApi(id, { signal } = {}) {
  return apiClient(`/api/payments/${encodeURIComponent(id)}`, { signal });
}

export function confirmPaymentApi(id, payload) {
  return apiClient(`/api/payments/${encodeURIComponent(id)}/confirm`, {
    method: 'POST',
    body: payload,
  });
}
