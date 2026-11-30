import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchTransactions } from '../services/transactionApi';

const PAGE_SIZE = 20;

// Paged list with "load more". Changing `types` or `filters` ({ customerId,
// supplierId, productId }) starts again from the first page.
export function useTransactionList(types, filters = {}) {
  const [state, setState] = useState({ items: [], hasMore: false, loading: true, error: null });
  const typesKey = types.join(',');
  const filtersKey = JSON.stringify(filters);
  const requestRef = useRef(null);

  const loadPage = useCallback(
    async (offset) => {
      requestRef.current?.abort();
      const controller = new AbortController();
      requestRef.current = controller;

      setState((previous) => ({ ...previous, loading: true, error: null }));
      try {
        const page = await fetchTransactions({
          types: typesKey ? typesKey.split(',') : [],
          ...JSON.parse(filtersKey),
          limit: PAGE_SIZE,
          offset,
          signal: controller.signal,
        });
        setState((previous) => ({
          items: offset === 0 ? page.items : [...previous.items, ...page.items],
          hasMore: page.hasMore,
          loading: false,
          error: null,
        }));
      } catch (error) {
        if (controller.signal.aborted) return;
        setState((previous) => ({ ...previous, loading: false, error }));
      }
    },
    [typesKey, filtersKey],
  );

  useEffect(() => {
    setState({ items: [], hasMore: false, loading: true, error: null });
    loadPage(0);
    return () => requestRef.current?.abort();
  }, [loadPage]);

  return {
    ...state,
    loadMore: () => loadPage(state.items.length),
    reload: () => loadPage(0),
  };
}
