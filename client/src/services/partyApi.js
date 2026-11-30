import { apiRequest } from './apiClient';

export function fetchCustomers({ signal } = {}) {
  return apiRequest('/customers', { signal });
}

export function fetchSuppliers({ signal } = {}) {
  return apiRequest('/suppliers', { signal });
}
