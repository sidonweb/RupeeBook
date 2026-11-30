import { formatRupees, paymentMethodLabel } from '../../utils/format';
import { useLanguage } from '../../i18n/LanguageContext';

// "What I've got so far" under a clarifying question, so the shopkeeper can
// spot a mis-heard name or number before the preview.
const money = (v) => formatRupees(v * 100);
const formats = {
  customer: (v) => v,
  product: (v) => v,
  quantity: (v) => v,
  unitPrice: money,
  totalAmount: money,
  amount: money,
  amountReceived: money,
  paymentMethod: paymentMethodLabel,
};

export default function UnderstoodSummary({ understood }) {
  const { t } = useLanguage();
  // The server marks a walk-in sale instead of sending a name.
  const values = understood.walkIn ? { ...understood, customer: t.voice.walkIn } : understood;
  const known = Object.keys(formats).filter((key) => values[key] !== null && values[key] !== undefined);
  if (known.length === 0) return null;

  return (
    <dl className="mt-2 flex flex-wrap gap-1.5 border-t border-line pt-2">
      {known.map((key) => (
        <div key={key} className="rounded-sm bg-sunken px-2 py-0.5 text-caption">
          <dt className="inline text-ink-muted">{t.voice.understood[key]}: </dt>
          <dd className="amount inline font-semibold">{formats[key](values[key])}</dd>
        </div>
      ))}
    </dl>
  );
}
