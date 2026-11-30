import { apiRequest } from './apiClient';

// Totals are never sent: the server prices everything and returns the figures.
export function previewSale(sale) {
  return apiRequest('/sales/preview', { method: 'POST', body: sale });
}

// `commit` comes from a preview: { endpoint: 'sales' | 'payments', body }.
// The body carries the preview's requestId, so retrying can't save twice.
// `lang` only chooses the language of the confirmation sentence.
export function commitEntry(commit, lang) {
  return apiRequest(`/${commit.endpoint}`, { method: 'POST', body: { ...commit.body, lang } });
}
