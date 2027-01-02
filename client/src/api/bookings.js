import { apiClient } from './client.js';

export function getBookingsApi({ signal } = {}) {
  return apiClient('/api/bookings', { signal });
}

export function getBookingByIdApi(id, { signal } = {}) {
  return apiClient(`/api/bookings/${encodeURIComponent(id)}`, { signal });
}

export function getBookingGalleryApi(id, { signal } = {}) {
  return apiClient(`/api/bookings/${encodeURIComponent(id)}/gallery`, { signal });
}

export function saveBookingSelectionApi(id, selectedPhotoIds) {
  return apiClient(`/api/bookings/${encodeURIComponent(id)}/gallery/selection`, {
    method: 'PUT',
    body: { selectedPhotoIds },
  });
}

export function receiveBookingPhotosApi(id) {
  return apiClient(`/api/bookings/${encodeURIComponent(id)}/receive`, {
    method: 'POST',
    body: {},
  });
}

export function listBookingsApi({ status, signal } = {}) {
  const params = new URLSearchParams();
  if (status !== undefined && status !== null && status !== '') {
    params.set('status', status);
  }
  const query = params.toString();
  return apiClient(query ? `/api/bookings?${query}` : '/api/bookings', { signal });
}

export function createBookingApi({ conversationId, editStaffId } = {}) {
  return apiClient('/api/bookings', {
    method: 'POST',
    body: {
      conversationId,
      ...(editStaffId ? { editStaffId } : {}),
    },
  });
}

export function getBookingDetailApi(bookingId, { signal } = {}) {
  return apiClient(`/api/bookings/${encodeURIComponent(bookingId)}`, { signal });
}

export function updateBookingApi(bookingId, payload) {
  return apiClient(`/api/bookings/${encodeURIComponent(bookingId)}`, {
    method: 'PATCH',
    body: payload,
  });
}

export function updateBookingFinalLinkApi(bookingId, payload) {
  return apiClient(`/api/bookings/${encodeURIComponent(bookingId)}/final-link`, {
    method: 'PATCH',
    body: payload,
  });
}

export function listBookingPaymentsApi({ bookingId, status, signal } = {}) {
  const params = new URLSearchParams();
  if (bookingId) params.set('bookingId', bookingId);
  if (status) params.set('status', status);
  const query = params.toString();
  return apiClient(query ? `/api/payments?${query}` : '/api/payments', { signal });
}
