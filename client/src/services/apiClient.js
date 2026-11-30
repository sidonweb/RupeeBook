const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

export class ApiError extends Error {
  constructor(message, status, details, code) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
    // Server reason such as INSUFFICIENT_STOCK; NETWORK when nothing came back.
    this.code = code;
  }
}

// Patchy mobile data can leave a request hanging; better to show a retry button.
const REQUEST_TIMEOUT_MS = 15000;

export async function apiRequest(path, { method = 'GET', body, signal } = {}) {
  // Plain controller instead of AbortSignal.any/timeout: older Android WebViews lack them.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  signal?.addEventListener('abort', () => controller.abort(), { once: true });

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      signal: controller.signal,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    // Caller cancelled (e.g. component unmounted): not an error to show.
    if (signal?.aborted) throw error;
    // status 0 = never got a response (offline, server down, timed out)
    throw new ApiError('Could not reach the server', 0, undefined, 'NETWORK');
  } finally {
    clearTimeout(timer);
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      payload?.error?.message ?? `Request failed with status ${response.status}`,
      response.status,
      payload?.error?.details,
      payload?.error?.code,
    );
  }

  return payload?.data;
}
