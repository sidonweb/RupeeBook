import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { Phone, Search, Users } from 'lucide-react';
import { useApi } from '../hooks/useApi';
import { fetchCustomers, fetchSuppliers } from '../services/partyApi';
import LoadingState from '../components/ui/LoadingState';
import ErrorState from '../components/ui/ErrorState';
import EmptyState from '../components/ui/EmptyState';
import TextField from '../components/ui/TextField';
import SegmentedControl from '../components/ui/SegmentedControl';
import IconButton from '../components/ui/IconButton';
import Amount from '../components/ui/Amount';
import { List, ListRow } from '../components/ui/List';
import PageHeader from '../components/PageHeader';
import { matchesSearch } from '../utils/search';
import { useLanguage } from '../i18n/LanguageContext';

// A positive balance means money is pending in that tab's direction.
function getTabs(t) {
  return {
    customers: {
      label: t.parties.customers,
      path: 'customers',
      fetcher: fetchCustomers,
      pendingLabel: t.parties.owesUs,
      totalLabel: t.parties.totalReceivable,
      pendingTone: 'danger',
      advanceLabel: t.parties.advanceReceived,
      empty: t.parties.emptyCustomers,
    },
    suppliers: {
      label: t.parties.suppliers,
      path: 'suppliers',
      fetcher: fetchSuppliers,
      pendingLabel: t.parties.weOwe,
      totalLabel: t.parties.totalPayable,
      pendingTone: 'warning',
      advanceLabel: t.parties.advancePaid,
      empty: t.parties.emptySuppliers,
    },
  };
}

function Balance({ amount, tab }) {
  const { t } = useLanguage();
  if (amount === 0) return <p className="text-label font-semibold text-ink-muted">{t.parties.settled}</p>;
  const isPending = amount > 0;
  return (
    <>
      <Amount paise={Math.abs(amount)} tone={isPending ? tab.pendingTone : 'success'} />
      <p className="text-caption text-ink-muted">{isPending ? tab.pendingLabel : tab.advanceLabel}</p>
    </>
  );
}

function PartyList({ data, tab }) {
  const { t } = useLanguage();
  const [query, setQuery] = useState('');
  const visible = data.items.filter((party) => matchesSearch(party.name, query));

  return (
    <>
      <div className="flex items-baseline justify-between gap-3 border-b border-line pb-3">
        <span className="font-semibold text-ink-muted">
          {tab.totalLabel} · {data.pending.partyCount} {tab.label}
        </span>
        <Amount paise={data.pending.total} tone={tab.pendingTone} className="text-title" />
      </div>

      <TextField
        label={t.parties.search(tab.label)}
        hideLabel
        leadingIcon={Search}
        type="search"
        placeholder={t.parties.searchPlaceholder}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />

      {visible.length === 0 ? (
        <EmptyState icon={Users} message={query ? t.parties.noMatch(query) : tab.empty} />
      ) : (
        <List>
          {visible.map((party) => (
            <ListRow
              key={party.id}
              to={`/${tab.path}/${party.id}`}
              title={party.name}
              subtitle={party.phone ?? t.parties.noPhone}
              trailing={<Balance amount={party.balance} tab={tab} />}
              action={
                party.phone ? (
                  <IconButton as="a" href={`tel:${party.phone}`} icon={Phone} label={t.parties.call(party.name)} className="text-brand-600" />
                ) : (
                  <span className="block size-12" />
                )
              }
            />
          ))}
        </List>
      )}
    </>
  );
}

export default function CustomersPage() {
  const { t } = useLanguage();
  const tabs = getTabs(t);
  const [searchParams, setSearchParams] = useSearchParams();
  const tabKey = searchParams.get('tab') === 'suppliers' ? 'suppliers' : 'customers';
  const tab = tabs[tabKey];
  const { data, error, loading, reload } = useApi(tab.fetcher, [tabKey]);

  function switchTab(next) {
    setSearchParams(next === 'customers' ? {} : { tab: next }, { replace: true });
  }

  return (
    <div className="space-y-4">
      <PageHeader title={t.parties.title} />
      <SegmentedControl
        label={t.parties.tabsLabel}
        options={Object.entries(tabs).map(([value, t]) => ({ value, label: t.label }))}
        value={tabKey}
        onChange={switchTab}
      />
      {loading && <LoadingState />}
      {error && !loading && <ErrorState error={error} onRetry={reload} />}
      {/* key resets the search box when switching tabs */}
      {data && !loading && !error && <PartyList key={tabKey} data={data} tab={tab} />}
    </div>
  );
}
