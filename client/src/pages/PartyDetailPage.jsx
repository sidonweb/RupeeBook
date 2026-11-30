import { useParams } from 'react-router';
import { Phone } from 'lucide-react';
import { useApi } from '../hooks/useApi';
import { apiRequest } from '../services/apiClient';
import LoadingState from '../components/ui/LoadingState';
import ErrorState from '../components/ui/ErrorState';
import Amount from '../components/ui/Amount';
import Panel from '../components/ui/Panel';
import { buttonClasses } from '../components/ui/Button';
import Section from '../components/ui/Section';
import TransactionHistory from '../components/transactions/TransactionHistory';
import { useLanguage } from '../i18n/LanguageContext';

// Same screen for a customer (/customers/:id) and a supplier (/suppliers/:id);
// only the wording and the money direction differ.
const kinds = {
  customer: { path: 'customers', filter: 'customerId', owes: 'owesUs', advance: 'advanceReceived', tone: 'danger' },
  supplier: { path: 'suppliers', filter: 'supplierId', owes: 'weOwe', advance: 'advancePaid', tone: 'warning' },
};

export default function PartyDetailPage({ kind }) {
  const { t } = useLanguage();
  const { id } = useParams();
  const config = kinds[kind];
  const { data: party, error, loading, reload } = useApi(
    ({ signal }) => apiRequest(`/${config.path}/${id}`, { signal }),
    [kind, id],
  );

  if (loading && !party) return <LoadingState />;
  if (error && !party) return <ErrorState error={error} onRetry={reload} />;

  const balanceLabel = t.parties[party.balance > 0 ? config.owes : party.balance < 0 ? config.advance : 'settled'];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-title font-bold">{party.name}</h1>
        <p className="text-label text-ink-muted">{party.phone ?? t.parties.noPhone}</p>
      </div>

      <Panel className="flex items-center justify-between gap-3 p-4">
        <div>
          <p className="text-label font-semibold text-ink-muted">{balanceLabel}</p>
          <Amount
            paise={Math.abs(party.balance)}
            tone={party.balance > 0 ? config.tone : party.balance < 0 ? 'success' : 'muted'}
            className="text-display leading-tight"
          />
        </div>
        {party.phone && (
          <a href={`tel:${party.phone}`} className={buttonClasses({ variant: 'secondary' })}>
            <Phone size={20} aria-hidden />
            {t.parties.phone}
          </a>
        )}
      </Panel>

      <Section title={t.parties.history}>
        <TransactionHistory filters={{ [config.filter]: Number(id) }} hideParty emptyMessage={t.parties.historyEmpty} />
      </Section>
    </div>
  );
}
