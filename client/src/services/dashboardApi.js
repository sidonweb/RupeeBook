import { apiRequest } from './apiClient';

export function fetchDashboard({ signal } = {}) {
  return apiRequest('/dashboard', { signal });
}
