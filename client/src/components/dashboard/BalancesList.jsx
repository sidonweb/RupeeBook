import { HandCoins, Package, Truck } from 'lucide-react';
import { List, ListRow } from '../ui/List';
import Amount from '../ui/Amount';
import Badge from '../ui/Badge';
import { useLanguage } from '../../i18n/LanguageContext';

function RowIcon({ icon: Icon, className }) {
  return (
    <span className={`flex size-10 items-center justify-center rounded-full ${className}`}>
      <Icon size={20} aria-hidden />
    </span>
  );
}

// Three running totals a shopkeeper checks most: who owes me, whom I owe, what's in the godown.
export default function BalancesList({ receivable, payable, inventory }) {
  const { t } = useLanguage();
  return (
    <List>
      <ListRow
        to="/customers"
        icon={<RowIcon icon={HandCoins} className="bg-danger-soft text-danger" />}
        title={t.dashboard.receivable}
        subtitle={t.dashboard.customersCount(receivable.partyCount)}
        trailing={<Amount paise={receivable.total} tone="danger" />}
      />
      <ListRow
        to="/customers?tab=suppliers"
        icon={<RowIcon icon={Truck} className="bg-warning-soft text-warning" />}
        title={t.dashboard.payable}
        subtitle={t.dashboard.suppliersCount(payable.partyCount)}
        trailing={<Amount paise={payable.total} tone="warning" />}
      />
      <ListRow
        to="/inventory"
        icon={<RowIcon icon={Package} className="bg-brand-50 text-brand-700" />}
        title={t.dashboard.stockValue}
        subtitle={
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {t.dashboard.itemsAvailable(inventory.inStockCount)}
            {inventory.lowStockCount > 0 && <Badge tone="warning">{t.dashboard.lowStock(inventory.lowStockCount)}</Badge>}
          </span>
        }
        trailing={<Amount paise={inventory.stockValue} />}
      />
    </List>
  );
}
