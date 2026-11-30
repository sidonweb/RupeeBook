import { useState } from 'react';
import { Package, Search } from 'lucide-react';
import { useApi } from '../hooks/useApi';
import { fetchProducts } from '../services/productApi';
import LoadingState from '../components/ui/LoadingState';
import ErrorState from '../components/ui/ErrorState';
import EmptyState from '../components/ui/EmptyState';
import TextField from '../components/ui/TextField';
import SegmentedControl from '../components/ui/SegmentedControl';
import { List, ListRow } from '../components/ui/List';
import StockBadge from '../components/StockBadge';
import PageHeader from '../components/PageHeader';
import { formatRupees, formatUnit } from '../utils/format';
import { matchesSearch } from '../utils/search';
import { useLanguage } from '../i18n/LanguageContext';

function ProductList({ products }) {
  const { t } = useLanguage();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const lowCount = products.filter((p) => p.isLowStock).length;

  const visible = products.filter(
    (product) => (filter === 'all' || product.isLowStock) && matchesSearch(product.name, query),
  );

  return (
    <>
      <TextField
        label={t.inventory.search}
        hideLabel
        leadingIcon={Search}
        type="search"
        placeholder={t.inventory.searchPlaceholder}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <SegmentedControl
        label={t.inventory.filterLabel}
        options={[
          { value: 'all', label: t.inventory.all },
          { value: 'low', label: t.inventory.low(lowCount) },
        ]}
        value={filter}
        onChange={setFilter}
      />
      {visible.length === 0 ? (
        <EmptyState icon={Package} message={query ? t.inventory.noMatch(query) : t.inventory.noLow} />
      ) : (
        <List>
          {visible.map((product) => (
            <ListRow
              key={product.id}
              to={`/inventory/${product.id}`}
              title={product.name}
              subtitle={<span className="amount">{formatRupees(product.sellingPrice)} / {formatUnit(product.unit)}</span>}
              trailing={<StockBadge product={product} />}
            />
          ))}
        </List>
      )}
    </>
  );
}

export default function InventoryPage() {
  const { t } = useLanguage();
  const { data: products, error, loading, reload } = useApi(fetchProducts);

  return (
    <div className="space-y-4">
      <PageHeader title={t.inventory.title} subtitle={products && t.inventory.subtitle(products.length)} />
      {loading && !products && <LoadingState />}
      {error && !products && <ErrorState error={error} onRetry={reload} />}
      {products &&
        (products.length === 0 ? (
          <EmptyState icon={Package} message={t.inventory.empty} />
        ) : (
          <ProductList products={products} />
        ))}
    </div>
  );
}
