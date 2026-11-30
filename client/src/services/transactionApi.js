import { apiRequest } from './apiClient';

export function fetchTransactions({ types = [], customerId, supplierId, productId, limit = 20, offset = 0, signal } = {}) {
  const params = new URLSearchParams({ limit, offset });
  if (types.length > 0) params.set('type', types.join(','));
  if (customerId) params.set('customerId', customerId);
  if (supplierId) params.set('supplierId', supplierId);
  if (productId) params.set('productId', productId);
  return apiRequest(`/transactions?${params}`, { signal });
}

export function fetchTransaction(id, { signal } = {}) {
  return apiRequest(`/transactions/${id}`, { signal });
}
