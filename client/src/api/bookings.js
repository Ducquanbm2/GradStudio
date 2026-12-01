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
