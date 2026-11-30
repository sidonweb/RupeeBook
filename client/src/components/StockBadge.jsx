import Badge from './ui/Badge';
import { formatQuantity } from '../utils/format';
import { useLanguage } from '../i18n/LanguageContext';

// isLowStock comes from the API so the threshold lives only on the server.
export default function StockBadge({ product }) {
  const { t } = useLanguage();
  if (product.quantity === 0) return <Badge tone="danger">{t.inventory.outOfStock}</Badge>;
  if (product.isLowStock) return <Badge tone="warning">{formatQuantity(product.quantity, product.unit)}</Badge>;
  return <span className="amount font-bold">{formatQuantity(product.quantity, product.unit)}</span>;
}
