import { apiClient } from './client.js';

export const getStaffJobs = (date, signal) =>
  apiClient(`/api/staff/jobs${date ? `?date=${encodeURIComponent(date)}` : ''}`, { signal });
export const updateStaffJob = (id, status) =>
  apiClient(`/api/staff/jobs/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: { status },
  });
export function uploadStaffPreview(bookingId, file) {
  const body = new FormData();
  body.append('file', file);
  return apiClient(`/api/bookings/${encodeURIComponent(bookingId)}/previews`, {
    method: 'POST',
    body,
  });
}
