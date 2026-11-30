import { useState } from 'react';
import { ReceiptText } from 'lucide-react';
import { useTransactionList } from '../../hooks/useTransactionList';
import LoadingState from '../ui/LoadingState';
import ErrorState from '../ui/ErrorState';
import EmptyState from '../ui/EmptyState';
import Button from '../ui/Button';
import { List } from '../ui/List';
import TransactionRow from './TransactionRow';
import TransactionDetailSheet from './TransactionDetailSheet';
import { formatDayHeading, shopDayKey } from '../../utils/format';
import { useLanguage } from '../../i18n/LanguageContext';

// Items arrive newest first, so a day's entries are always next to each other.
function groupByDay(transactions) {
  const groups = [];
  for (const transaction of transactions) {
    const key = shopDayKey(transaction.createdAt);
    if (groups.at(-1)?.key !== key) groups.push({ key, items: [] });
    groups.at(-1).items.push(transaction);
  }
  return groups;
}

// Day-grouped, paged list with a detail sheet. Used by the Transactions screen
// and the customer/product detail screens (via `filters`).
export default function TransactionHistory({ types = [], filters, hideParty = false, emptyMessage }) {
  const { t } = useLanguage();
  const { items, hasMore, loading, error, loadMore, reload } = useTransactionList(types, filters);
  const [selectedId, setSelectedId] = useState(null);
  const firstLoad = items.length === 0;

  return (
    <div className="space-y-4">
      {firstLoad && loading && <LoadingState />}
      {firstLoad && error && <ErrorState error={error} onRetry={reload} />}
      {firstLoad && !loading && !error && <EmptyState icon={ReceiptText} message={emptyMessage ?? t.transactions.none} />}

      {groupByDay(items).map((group) => (
        <section key={group.key} className="space-y-2">
          <h3 className="text-label font-bold text-ink-muted">{formatDayHeading(group.items[0].createdAt)}</h3>
          <List>
            {group.items.map((transaction) => (
              <TransactionRow key={transaction.id} transaction={transaction} onSelect={setSelectedId} timeOnly hideParty={hideParty} />
            ))}
          </List>
        </section>
      ))}

      {!firstLoad && error && <ErrorState error={error} onRetry={loadMore} />}
      {hasMore && !error && (
        <Button variant="secondary" fullWidth disabled={loading} onClick={loadMore}>
          {loading ? t.common.loading : t.common.loadMore}
        </Button>
      )}

      <TransactionDetailSheet transactionId={selectedId} onClose={() => setSelectedId(null)} />
    </div>
  );
}
