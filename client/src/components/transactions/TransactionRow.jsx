import { ListRow } from '../ui/List';
import Amount from '../ui/Amount';
import { describeTransactionTitle, getTransactionType } from '../../utils/transactionTypes';
import { formatRupees, formatTime, formatTransactionTime } from '../../utils/format';
import { useLanguage } from '../../i18n/LanguageContext';

const iconToneClasses = {
  brand: 'bg-brand-50 text-brand-700',
  neutral: 'bg-sunken text-ink-muted',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
};

export function TransactionIcon({ type }) {
  const { icon: Icon, tone } = getTransactionType(type);
  return (
    <span className={`flex size-10 items-center justify-center rounded-full ${iconToneClasses[tone]}`}>
      <Icon size={20} aria-hidden />
    </span>
  );
}

function TransactionAmount({ transaction, meta }) {
  if (meta.moneyDirection) {
    const isIn = meta.moneyDirection === 'in';
    return <Amount paise={transaction.totalAmount} sign={isIn ? '+' : '−'} tone={isIn ? 'success' : 'warning'} />;
  }
  return (
    <>
      <Amount paise={transaction.totalAmount} />
      {transaction.outstandingAmount > 0 && (
        <p className={`text-label font-semibold ${meta.pendingTone === 'danger' ? 'text-danger' : 'text-warning'}`}>
          {formatRupees(transaction.outstandingAmount)} {meta.pendingShort}
        </p>
      )}
    </>
  );
}

// `timeOnly` when the list is already grouped under a day heading; `hideParty`
// on a customer's own page, where repeating their name on every row is noise.
export default function TransactionRow({ transaction, onSelect, timeOnly = false, hideParty = false }) {
  const meta = getTransactionType(transaction.type);
  const when = timeOnly ? formatTime(transaction.createdAt) : formatTransactionTime(transaction.createdAt);
  const { t } = useLanguage();
  const items = transaction.itemCount > 0 ? ` · ${t.transactions.items(transaction.itemCount)}` : '';
  // Payment titles already say "payment from …", so repeating the type would be noise.
  const typePrefix = meta.title || hideParty ? '' : `${meta.label} · `;

  return (
    <ListRow
      onSelect={onSelect && (() => onSelect(transaction.id))}
      icon={<TransactionIcon type={transaction.type} />}
      title={hideParty ? meta.label : describeTransactionTitle(transaction)}
      subtitle={`${typePrefix}${when}${items}`}
      trailing={<TransactionAmount transaction={transaction} meta={meta} />}
    />
  );
}
