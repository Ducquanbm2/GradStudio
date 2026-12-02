import { apiClient } from './client.js';

export function getCatalogueApi({ signal } = {}) {
  return apiClient('/api/catalogue', { signal });
}
