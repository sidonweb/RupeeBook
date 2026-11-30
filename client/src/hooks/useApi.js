import { useCallback, useEffect, useRef, useState } from 'react';

// Runs `fetcher({ signal })` and re-runs it when `deps` change. Pass `null` as the
// fetcher to skip fetching (e.g. a sheet that isn't open yet).
export function useApi(fetcher, deps = []) {
  const enabled = fetcher !== null;
  const [state, setState] = useState({ data: null, error: null, loading: enabled });

  // Keep the latest fetcher without making it a dependency, so callers can pass
  // inline arrow functions and only list the values that should trigger a refetch.
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const load = useCallback(async (signal) => {
    if (!fetcherRef.current) return;
    setState((previous) => ({ ...previous, error: null, loading: true }));
    try {
      const data = await fetcherRef.current({ signal });
      setState({ data, error: null, loading: false });
    } catch (error) {
      if (signal?.aborted) return;
      setState((previous) => ({ ...previous, error, loading: false }));
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      setState({ data: null, error: null, loading: false });
      return undefined;
    }
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
    // deps come from the caller, hence the spread.
  }, [enabled, load, ...deps]);

  const reload = useCallback(() => load(), [load]);

  return { ...state, reload };
}
