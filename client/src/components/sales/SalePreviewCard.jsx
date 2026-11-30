import { User } from 'lucide-react';
import Amount from '../ui/Amount';
import Badge from '../ui/Badge';
import { formatQuantity, formatRupees, paymentMethodLabel } from '../../utils/format';
import { useLanguage } from '../../i18n/LanguageContext';

function Row({ label, children, strong = false }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1">
      <dt className={strong ? 'font-bold' : 'text-ink-muted'}>{label}</dt>
      <dd className="text-right">{children}</dd>
    </div>
  );
}

// Every figure here comes from the server's preview; nothing is added up in the browser.
export default function SalePreviewCard({ preview }) {
  const { t } = useLanguage();
  const p = t.sale.preview;
  const customerName = preview.customer?.name ?? t.sale.walkInName;

  return (
    <section aria-label={p.newSale} className="overflow-hidden rounded-lg border-2 border-brand-100 bg-surface">
      <header className="flex items-center justify-between gap-2 bg-brand-50 px-4 py-2.5">
        <span className="text-label font-bold tracking-wide text-brand-700">{p.newSale}</span>
        {preview.customer?.isNew && <Badge tone="warning">{p.newCustomer}</Badge>}
      </header>

      <div className="flex items-center gap-2 border-b border-line px-4 py-3">
        <User size={20} aria-hidden className="text-ink-muted" />
        <span className="text-heading font-bold">{customerName}</span>
      </div>

      <ul className="divide-y divide-line px-4">
        {preview.items.map((item) => (
          <li key={item.productId} className="py-3">
            <div className="flex items-start justify-between gap-3">
              <p className="font-semibold">{item.productName}</p>
              <Amount paise={item.lineTotal} />
            </div>
            <p className="amount text-label text-ink-muted">
              {formatQuantity(item.quantity, item.unit)} × {formatRupees(item.unitPrice)}
            </p>
            <p className="text-caption text-ink-subtle">{p.stock}: {item.stockBefore} → {item.stockAfter}</p>
          </li>
        ))}
      </ul>

      <dl className="border-t-2 border-dashed border-line px-4 py-3">
        <Row label={p.total} strong>
          <Amount paise={preview.totalAmount} className="text-heading" />
        </Row>
        <Row label={`${p.received}${preview.paymentMethod ? ` (${paymentMethodLabel(preview.paymentMethod)})` : ''}`}>
          <Amount paise={preview.amountReceived} tone="success" />
        </Row>
        <Row label={p.remaining}>
          <Amount paise={preview.outstandingAmount} tone={preview.outstandingAmount > 0 ? 'danger' : 'muted'} />
        </Row>
        {preview.customer && (
          <p className="mt-2 rounded-md bg-sunken px-3 py-2 text-label">
            {p.balance(customerName)} {formatRupees(preview.customer.balanceBefore)} →{' '}
            <span className={`amount font-bold ${preview.balanceAfter > 0 ? 'text-danger' : 'text-ink'}`}>{formatRupees(preview.balanceAfter)}</span>
          </p>
        )}
      </dl>
    </section>
  );
}
