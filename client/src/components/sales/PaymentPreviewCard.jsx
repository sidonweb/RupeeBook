import { ArrowDownLeft } from 'lucide-react';
import Amount from '../ui/Amount';
import { formatRupees, paymentMethodLabel } from '../../utils/format';
import { useLanguage } from '../../i18n/LanguageContext';

export default function PaymentPreviewCard({ preview }) {
  const { t } = useLanguage();
  return (
    <section aria-label={t.sale.preview.paymentReceived} className="overflow-hidden rounded-lg border-2 border-success/30 bg-surface">
      <header className="bg-success-soft px-4 py-2.5 text-label font-bold tracking-wide text-success">{t.sale.preview.paymentReceived}</header>
      <div className="flex items-center justify-between gap-3 px-4 py-4">
        <span className="flex items-center gap-2 text-heading font-bold">
          <ArrowDownLeft size={20} aria-hidden className="text-success" />
          {preview.customer.name}
        </span>
        <span className="text-right">
          <Amount paise={preview.amount} tone="success" className="block text-title" />
          <span className="text-label text-ink-muted">{paymentMethodLabel(preview.paymentMethod)}</span>
        </span>
      </div>
      <p className="border-t border-line px-4 py-3 text-label">
        {t.sale.preview.balanceShort} {formatRupees(preview.customer.balanceBefore)} →{' '}
        <span className="amount font-bold">{formatRupees(preview.balanceAfter)}</span>
      </p>
    </section>
  );
}
