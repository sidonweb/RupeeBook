import { ArrowDownLeft, ArrowUpRight, PackagePlus, ShoppingBag } from 'lucide-react';
import { getStrings } from '../i18n/language';

// How each transaction type looks. `moneyDirection` is from the shop's side and
// drives the +/− sign and colour on payments. Words come from i18n/strings.js.
const looks = {
  sale: { icon: ShoppingBag, tone: 'brand', receivedTone: 'success', pendingTone: 'danger' },
  // Money going out is never green.
  purchase: { icon: PackagePlus, tone: 'neutral', receivedTone: 'default', pendingTone: 'warning' },
  payment_received: { icon: ArrowDownLeft, tone: 'success', moneyDirection: 'in' },
  supplier_payment: { icon: ArrowUpRight, tone: 'warning', moneyDirection: 'out' },
};

export function getTransactionType(type) {
  const words = getStrings().transactionTypes[type] ?? { label: type };
  return { ...(looks[type] ?? { icon: ShoppingBag, tone: 'neutral' }), ...words };
}

export function describeTransactionTitle(transaction) {
  const meta = getTransactionType(transaction.type);
  const name = transaction.partyName ?? meta.walkIn ?? '';
  return meta.title ? meta.title(name) : name;
}

// Filter chips on the Transactions screen. `types` maps to the API's ?type= list.
export function getTransactionFilters() {
  const labels = getStrings().transactions.filters;
  return [
    { value: 'all', label: labels.all, types: [] },
    { value: 'sale', label: labels.sale, types: ['sale'] },
    { value: 'purchase', label: labels.purchase, types: ['purchase'] },
    { value: 'payment', label: labels.payment, types: ['payment_received', 'supplier_payment'] },
  ];
}
