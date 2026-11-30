import { apiRequest } from './apiClient';

// One conversation turn. `pending` is whatever the previous turn returned;
// `lang` picks the language of the reply ('hi' or 'en').
export function sendAssistantMessage({ text, pending, edit, lang }) {
  return apiRequest('/assistant/message', { method: 'POST', body: { text, pending, edit, lang } });
}
