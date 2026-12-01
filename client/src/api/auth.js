import { apiClient } from './client.js';

export function loginApi(credentials) {
  return apiClient('/api/auth/login', {
    method: 'POST',
    body: credentials,
  });
}

export function getMeApi() {
  return apiClient('/api/auth/me');
}

export function logoutApi() {
  return apiClient('/api/auth/logout', {
    method: 'POST',
    body: {},
  });
}
