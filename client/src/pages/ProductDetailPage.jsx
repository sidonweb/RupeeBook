import { useParams } from 'react-router';
import { useApi } from '../hooks/useApi';
import { apiRequest } from '../services/apiClient';
import LoadingState from '../components/ui/LoadingState';
import ErrorState from '../components/ui/ErrorState';
import Amount from '../components/ui/Amount';
import Badge from '../components/ui/Badge';
import Panel from '../components/ui/Panel';
import Section from '../components/ui/Section';
import TransactionHistory from '../components/transactions/TransactionHistory';
import { formatQuantity, formatUnit } from '../utils/format';
import { useLanguage } from '../i18n/LanguageContext';

export default function ProductDetailPage() {
  const { t } = useLanguage();
  const { id } = useParams();
  const { data: product, error, loading, reload } = useApi(({ signal }) => apiRequest(`/products/${id}`, { signal }), [id]);

  if (loading && !product) return <LoadingState />;
  if (error && !product) return <ErrorState error={error} onRetry={reload} />;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-title font-bold">{product.name}</h1>
        {product.quantity === 0 ? <Badge tone="danger">{t.inventory.stockOver}</Badge> : product.isLowStock && <Badge tone="warning">{t.inventory.lowBadge}</Badge>}
      </div>

      <Panel className="grid grid-cols-2 divide-x divide-line">
        <div className="p-4">
          <p className="text-label font-semibold text-ink-muted">{t.inventory.inStock}</p>
          <p className={`amount text-display leading-tight font-bold ${product.isLowStock ? 'text-warning' : ''}`}>
            {formatQuantity(product.quantity, product.unit)}
          </p>
        </div>
        <div className="p-4">
          <p className="text-label font-semibold text-ink-muted">{t.inventory.rate(formatUnit(product.unit))}</p>
          <Amount paise={product.sellingPrice} className="text-display leading-tight" />
        </div>
      </Panel>

      <Section title={t.inventory.history}>
        <TransactionHistory filters={{ productId: Number(id) }} emptyMessage={t.inventory.historyEmpty} />
      </Section>
    </div>
  );
}
