import { useState } from 'react';
import { ClipboardList, ReceiptText } from 'lucide-react';
import { ButtonLink } from '../components/ui/Button';
import { useApi } from '../hooks/useApi';
import { fetchDashboard } from '../services/dashboardApi';
import LoadingState from '../components/ui/LoadingState';
import ErrorState from '../components/ui/ErrorState';
import EmptyState from '../components/ui/EmptyState';
import Section from '../components/ui/Section';
import { List } from '../components/ui/List';
import Greeting from '../components/dashboard/Greeting';
import VoiceEntryCard from '../components/dashboard/VoiceEntryCard';
import TodayPanel from '../components/dashboard/TodayPanel';
import BalancesList from '../components/dashboard/BalancesList';
import TransactionRow from '../components/transactions/TransactionRow';
import TransactionDetailSheet from '../components/transactions/TransactionDetailSheet';
import { useLanguage } from '../i18n/LanguageContext';

function DashboardContent({ data }) {
  const { t } = useLanguage();
  const [selectedId, setSelectedId] = useState(null);

  return (
    <>
      <div className="grid gap-4 lg:grid-cols-2">
        <TodayPanel today={data.today} />
        <BalancesList receivable={data.receivable} payable={data.payable} inventory={data.inventory} />
      </div>

      <Section title={t.dashboard.recent} linkTo="/transactions" linkLabel={t.common.seeAll}>
        {data.recentTransactions.length === 0 ? (
          <EmptyState icon={ReceiptText} message={t.dashboard.noTransactions} />
        ) : (
          <List>
            {data.recentTransactions.map((transaction) => (
              <TransactionRow key={transaction.id} transaction={transaction} onSelect={setSelectedId} />
            ))}
          </List>
        )}
      </Section>

      <TransactionDetailSheet transactionId={selectedId} onClose={() => setSelectedId(null)} />
    </>
  );
}

export default function DashboardPage() {
  const { t } = useLanguage();
  const { data, error, loading, reload } = useApi(fetchDashboard);

  return (
    <div className="space-y-5">
      <Greeting />
      <div className="space-y-2">
        <VoiceEntryCard />
        <ButtonLink to="/sales/new" variant="ghost" fullWidth icon={ClipboardList}>
          {t.dashboard.formLink}
        </ButtonLink>
      </div>
      {loading && !data && <LoadingState />}
      {error && !data && <ErrorState error={error} onRetry={reload} />}
      {data && <DashboardContent data={data} />}
    </div>
  );
}
