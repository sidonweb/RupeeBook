import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import Panel from '../ui/Panel';
import Amount from '../ui/Amount';
import { useLanguage } from '../../i18n/LanguageContext';

function Figure({ label, paise, count }) {
  const { t } = useLanguage();
  return (
    <div className="px-4 py-3">
      <p className="text-label font-semibold text-ink-muted">{label}</p>
      <Amount paise={paise} className="block text-display leading-tight" />
      <p className="text-caption text-ink-muted">{t.dashboard.bills(count)}</p>
    </div>
  );
}

function CashFlow({ icon: Icon, label, paise, tone }) {
  return (
    <p className="flex items-center gap-1.5 text-label">
      <Icon size={16} aria-hidden className={tone === 'success' ? 'text-success' : 'text-warning'} />
      <span className="text-ink-muted">{label}</span>
      <Amount paise={paise} tone={tone} />
    </p>
  );
}

export default function TodayPanel({ today }) {
  const { t } = useLanguage();
  return (
    <Panel as="section" aria-labelledby="today-heading">
      <h2 id="today-heading" className="px-4 pt-3 text-heading font-bold">
        {t.dashboard.todayTitle}
      </h2>
      <div className="grid grid-cols-2 divide-x divide-line">
        <Figure label={t.dashboard.sales} paise={today.salesTotal} count={today.saleCount} />
        <Figure label={t.dashboard.purchases} paise={today.purchasesTotal} count={today.purchaseCount} />
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-1 border-t border-line px-4 py-3">
        <CashFlow icon={ArrowDownLeft} label={t.dashboard.moneyIn} paise={today.moneyIn} tone="success" />
        <CashFlow icon={ArrowUpRight} label={t.dashboard.moneyOut} paise={today.moneyOut} tone="warning" />
      </div>
    </Panel>
  );
}
