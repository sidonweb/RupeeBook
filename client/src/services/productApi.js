import { apiRequest } from './apiClient';

export function fetchProducts({ signal } = {}) {
  return apiRequest('/products', { signal });
}
