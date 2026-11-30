import { useSearchParams } from 'react-router';
import SegmentedControl from '../components/ui/SegmentedControl';
import PageHeader from '../components/PageHeader';
import TransactionHistory from '../components/transactions/TransactionHistory';
import { getTransactionFilters } from '../utils/transactionTypes';
import { useLanguage } from '../i18n/LanguageContext';

export default function TransactionsPage() {
  const { t } = useLanguage();
  const transactionFilters = getTransactionFilters();
  const [searchParams, setSearchParams] = useSearchParams();
  const filter = transactionFilters.find((f) => f.value === searchParams.get('type')) ?? transactionFilters[0];

  function changeFilter(value) {
    setSearchParams(value === 'all' ? {} : { type: value }, { replace: true });
  }

  return (
    <div className="space-y-4">
      <PageHeader title={t.transactions.title} subtitle={t.transactions.subtitle} />
      <SegmentedControl label={t.transactions.filterLabel} options={transactionFilters} value={filter.value} onChange={changeFilter} />
      <TransactionHistory types={filter.types} emptyMessage={t.transactions.empty} />
    </div>
  );
}
