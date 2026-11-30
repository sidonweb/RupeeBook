import Sheet from '../ui/Sheet';
import Badge from '../ui/Badge';
import Amount from '../ui/Amount';
import Button from '../ui/Button';
import LoadingState from '../ui/LoadingState';
import ErrorState from '../ui/ErrorState';
import { TransactionIcon } from './TransactionRow';
import { useApi } from '../../hooks/useApi';
import { fetchTransaction } from '../../services/transactionApi';
import { describeTransactionTitle, getTransactionType } from '../../utils/transactionTypes';
import { formatDateTime, formatQuantity, formatRupees, paymentMethodLabel } from '../../utils/format';
import { useLanguage } from '../../i18n/LanguageContext';

function LineItems({ items }) {
  return (
    <ul className="divide-y divide-line border-y border-line">
      {items.map((item) => (
        <li key={item.id} className="flex items-start justify-between gap-3 py-3">
          <div className="min-w-0">
            <p className="font-semibold">{item.productName}</p>
            <p className="amount text-label text-ink-muted">
              {formatQuantity(item.quantity, item.unit)} × {formatRupees(item.unitPrice)}
            </p>
          </div>
          <Amount paise={item.lineTotal} />
        </li>
      ))}
    </ul>
  );
}

function TotalsRow({ label, children }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <dt className="text-ink-muted">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function TransactionDetail({ transaction }) {
  const { t } = useLanguage();
  const meta = getTransactionType(transaction.type);
  const isPayment = Boolean(meta.moneyDirection);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <TransactionIcon type={transaction.type} />
        <div className="min-w-0 flex-1">
          <p className="text-heading font-bold leading-snug">{describeTransactionTitle(transaction)}</p>
          <p className="text-label text-ink-muted">{formatDateTime(transaction.createdAt)}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Badge tone={meta.tone}>{meta.label}</Badge>
        {transaction.paymentMethod && <Badge>{paymentMethodLabel(transaction.paymentMethod)}</Badge>}
        {!isPayment && transaction.outstandingAmount === 0 && <Badge tone="success">{t.transactions.fullyPaid}</Badge>}
      </div>

      {transaction.items.length > 0 && <LineItems items={transaction.items} />}

      <dl>
        <TotalsRow label={t.transactions.total}>
          <Amount paise={transaction.totalAmount} className="text-heading" />
        </TotalsRow>
        {!isPayment && (
          <>
            <TotalsRow label={meta.received}>
              <Amount paise={transaction.amountReceived} tone={meta.receivedTone} />
            </TotalsRow>
            {transaction.outstandingAmount > 0 && (
              <TotalsRow label={meta.pending}>
                <Amount paise={transaction.outstandingAmount} tone={meta.pendingTone} />
              </TotalsRow>
            )}
          </>
        )}
      </dl>
    </div>
  );
}

export default function TransactionDetailSheet({ transactionId, onClose }) {
  const { t } = useLanguage();
  const open = transactionId !== null;
  const { data, error, loading, reload } = useApi(
    open ? ({ signal }) => fetchTransaction(transactionId, { signal }) : null,
    [transactionId],
  );

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t.transactions.detailTitle}
      footer={
        <Button variant="secondary" fullWidth onClick={onClose}>
          {t.common.close}
        </Button>
      }
    >
      {loading && <LoadingState />}
      {error && !loading && <ErrorState error={error} onRetry={reload} />}
      {data && !loading && !error && <TransactionDetail transaction={data} />}
    </Sheet>
  );
}
