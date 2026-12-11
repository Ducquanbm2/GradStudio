import { apiClient } from './client.js';

export function listAdminAccountsApi({ signal } = {}) {
  return apiClient('/api/admin/accounts', { signal });
}

export function createAdminAccountApi(payload) {
  return apiClient('/api/admin/accounts', {
    method: 'POST',
    body: payload,
  });
}

export function getAdminSettingsApi({ signal } = {}) {
  return apiClient('/api/admin/settings', { signal });
}

export function updateAdminSettingsApi(payload) {
  return apiClient('/api/admin/settings', {
    method: 'PUT',
    body: payload,
  });
}
