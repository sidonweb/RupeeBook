import { useState } from 'react';
import { Check } from 'lucide-react';
import { useApi } from '../../hooks/useApi';
import { fetchProducts } from '../../services/productApi';
import { fetchCustomers } from '../../services/partyApi';
import { previewSale } from '../../services/salesApi';
import TextField from '../ui/TextField';
import SelectField from '../ui/SelectField';
import SegmentedControl from '../ui/SegmentedControl';
import Button from '../ui/Button';
import LoadingState from '../ui/LoadingState';
import ErrorState from '../ui/ErrorState';
import { formatRupees, formatUnit } from '../../utils/format';
import { useLanguage } from '../../i18n/LanguageContext';
import { getStrings } from '../../i18n/language';

export const EMPTY_SALE_FORM = {
  customer: 'walk-in',
  newCustomerName: '',
  productId: '',
  quantity: '',
  unitPrice: '',
  amountReceived: '',
  fullPayment: false,
  paymentMethod: 'cash',
};

const methodOptions = () => Object.entries(getStrings().methods).map(([value, label]) => ({ value, label }));

const paiseToRupeesText = (paise) => (paise == null ? '' : String(paise / 100));

// Rupees as typed ("250", "250.50") → whole paise. Anything else → null.
function rupeesToPaise(text) {
  if (String(text).trim() === '') return null;
  const value = Number(String(text).replace(/,/g, ''));
  return Number.isFinite(value) && value >= 0 ? Math.round(value * 100) : null;
}

// Pre-fill the form from a server preview (the voice "edit" button).
export function saleFormFromPreview(preview) {
  const item = preview.items[0];
  let customer = 'walk-in';
  if (preview.customer?.isNew) customer = 'new';
  else if (preview.customer?.id) customer = String(preview.customer.id);
  return {
    ...EMPTY_SALE_FORM,
    customer,
    newCustomerName: preview.customer?.isNew ? preview.customer.name : '',
    productId: String(item.productId),
    quantity: String(item.quantity),
    unitPrice: paiseToRupeesText(item.unitPrice),
    amountReceived: paiseToRupeesText(preview.amountReceived),
    paymentMethod: preview.paymentMethod ?? 'cash',
  };
}

function fetchFormData({ signal }) {
  return Promise.all([fetchCustomers({ signal }), fetchProducts({ signal })]).then(([customers, products]) => ({
    customers: customers.items,
    products,
  }));
}

// Turns a server refusal into a message next to the field it's about.
function errorsFromServer(error) {
  const d = error.details ?? {};
  const e = getStrings().sale.errors;
  switch (error.code) {
    case 'INSUFFICIENT_STOCK':
      return { quantity: e.stock(d.available, formatUnit(d.unit)) };
    case 'INVALID_QUANTITY':
      return { quantity: e.whole };
    case 'PAYMENT_EXCEEDS_TOTAL':
      return { amountReceived: e.exceedsTotal(formatRupees(d.totalAmount)) };
    case 'PAYMENT_METHOD_REQUIRED':
      return { paymentMethod: e.method };
    case 'CREDIT_NEEDS_CUSTOMER':
      return { customer: e.creditNeedsCustomer };
    case 'NETWORK':
      return { form: e.network };
    default:
      return { form: error.message || e.generic };
  }
}

function validate(form) {
  const errors = {};
  const e = getStrings().sale.errors;
  if (form.customer === 'new' && !form.newCustomerName.trim()) errors.newCustomerName = e.customerName;
  if (!form.productId) errors.productId = e.product;
  const quantity = Number(form.quantity);
  if (!(quantity > 0)) errors.quantity = e.quantity;
  if (rupeesToPaise(form.unitPrice) === null) errors.unitPrice = e.rate;
  if (!form.fullPayment && rupeesToPaise(form.amountReceived || '0') === null) errors.amountReceived = e.amount;
  return errors;
}

function toSaleInput(form) {
  let customer = null;
  if (form.customer === 'new') customer = { newName: form.newCustomerName.trim() };
  else if (form.customer !== 'walk-in') customer = { id: Number(form.customer) };
  const amountReceived = rupeesToPaise(form.amountReceived || '0');
  return {
    customer,
    items: [{ productId: Number(form.productId), quantity: Number(form.quantity), unitPrice: rupeesToPaise(form.unitPrice) }],
    amountReceived,
    paymentMethod: amountReceived > 0 || form.fullPayment ? form.paymentMethod : null,
  };
}

function SaleFormFields({ data, form, setForm, onSubmit, submitLabel }) {
  const { t } = useLanguage();
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const update = (field) => (event) => setForm((f) => ({ ...f, [field]: event.target.value }));
  const product = data.products.find((p) => String(p.id) === form.productId);

  function chooseProduct(event) {
    const next = data.products.find((p) => String(p.id) === event.target.value);
    // Fill the list rate only if the user hasn't typed a price yet.
    setForm((f) => ({ ...f, productId: event.target.value, unitPrice: f.unitPrice || paiseToRupeesText(next?.sellingPrice) }));
  }

  async function submit(event) {
    event.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    try {
      let input = toSaleInput(form);
      if (form.fullPayment) {
        // "Paid in full" needs the total, and the total is the server's to calculate.
        const { preview } = await previewSale({ ...input, amountReceived: 0, paymentMethod: null });
        input = { ...input, amountReceived: preview.totalAmount, paymentMethod: form.paymentMethod };
      }
      await onSubmit(input);
    } catch (error) {
      setErrors(errorsFromServer(error));
    } finally {
      setBusy(false);
    }
  }

  const customerOptions = [
    { value: 'walk-in', label: t.sale.walkIn },
    ...data.customers.map((c) => ({ value: String(c.id), label: c.balance > 0 ? t.sale.owes(c.name, formatRupees(c.balance)) : c.name })),
    { value: 'new', label: t.sale.newCustomerOption },
  ];
  const productOptions = [
    { value: '', label: t.sale.chooseProduct, disabled: true },
    ...data.products.map((p) => ({ value: String(p.id), label: t.sale.productLeft(p.name, p.quantity, formatUnit(p.unit)), disabled: p.quantity <= 0 })),
  ];

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <SelectField label={t.sale.customer} value={form.customer} onChange={update('customer')} options={customerOptions} error={errors.customer} />
      {form.customer === 'new' && (
        <TextField label={t.sale.newCustomerName} value={form.newCustomerName} onChange={update('newCustomerName')} error={errors.newCustomerName} autoComplete="off" />
      )}

      <SelectField label={t.sale.product} value={form.productId} onChange={chooseProduct} options={productOptions} error={errors.productId} />

      <div className="grid grid-cols-2 gap-3">
        <TextField
          label={`${t.sale.quantity}${product ? ` (${formatUnit(product.unit)})` : ''}`}
          inputMode="decimal"
          value={form.quantity}
          onChange={update('quantity')}
          error={errors.quantity}
        />
        <TextField label={t.sale.rate} inputMode="decimal" value={form.unitPrice} onChange={update('unitPrice')} error={errors.unitPrice} />
      </div>

      <fieldset className="space-y-2">
        <legend className="mb-1.5 text-label font-semibold">{t.sale.paymentReceived}</legend>
        <SegmentedControl
          label={t.sale.paymentLabel}
          options={[
            { value: 'full', label: t.sale.full },
            { value: 'part', label: t.sale.partial },
          ]}
          value={form.fullPayment ? 'full' : 'part'}
          onChange={(value) => setForm((f) => ({ ...f, fullPayment: value === 'full' }))}
        />
        {!form.fullPayment && (
          <TextField
            label={t.sale.amount}
            hint={t.sale.amountHint}
            inputMode="decimal"
            value={form.amountReceived}
            onChange={update('amountReceived')}
            error={errors.amountReceived}
          />
        )}
      </fieldset>

      <fieldset className="space-y-1.5">
        <legend className="mb-1.5 text-label font-semibold">{t.sale.method}</legend>
        <SegmentedControl label={t.sale.methodLabel} options={methodOptions()} value={form.paymentMethod} onChange={(value) => setForm((f) => ({ ...f, paymentMethod: value }))} />
        {errors.paymentMethod && <p className="text-label text-danger">{errors.paymentMethod}</p>}
      </fieldset>

      {errors.form && (
        <p role="alert" className="rounded-md bg-danger-soft px-3 py-2 text-label text-danger">
          {errors.form}
        </p>
      )}

      <Button type="submit" size="lg" fullWidth icon={Check} disabled={busy}>
        {busy ? t.sale.checking : submitLabel ?? t.sale.next}
      </Button>
    </form>
  );
}

// `form`/`setForm` are owned by the parent so a draft survives refreshes and edits.
export default function SaleForm({ form, setForm, onSubmit, submitLabel }) {
  const { data, error, loading, reload } = useApi(fetchFormData);
  if (loading && !data) return <LoadingState />;
  if (error && !data) return <ErrorState error={error} onRetry={reload} />;
  return <SaleFormFields data={data} form={form} setForm={setForm} onSubmit={onSubmit} submitLabel={submitLabel} />;
}
