import { useEffect, useState } from 'react';

// useState that survives a page refresh in the same tab. Storage can be
// unavailable (private mode, blocked site data), so every access is guarded.
export function useSessionState(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const stored = window.sessionStorage.getItem(key);
      return stored === null ? initialValue : JSON.parse(stored);
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      window.sessionStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Not fatal: the app works, it just won't survive a refresh.
    }
  }, [key, value]);

  return [value, setValue];
}
