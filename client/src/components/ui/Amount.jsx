import { formatRupees } from '../../utils/format';

const toneClasses = {
  default: 'text-ink',
  muted: 'text-ink-muted',
  success: 'text-success',
  danger: 'text-danger',
  warning: 'text-warning',
};

export default function Amount({ paise, tone = 'default', sign = '', className = '' }) {
  return (
    <span className={`amount font-bold ${toneClasses[tone]} ${className}`}>
      {sign}
      {formatRupees(paise)}
    </span>
  );
}
