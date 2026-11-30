import { CircleAlert, RefreshCw, WifiOff } from 'lucide-react';
import Button from './Button';
import { useLanguage } from '../../i18n/LanguageContext';

// 0 = fetch never got a response; 502–504 = nginx/dev proxy up but the API isn't.
const CONNECTION_STATUSES = [0, 502, 503, 504];

export default function ErrorState({ error, onRetry }) {
  const { t } = useLanguage();
  const isConnectionProblem = CONNECTION_STATUSES.includes(error?.status);
  const Icon = isConnectionProblem ? WifiOff : CircleAlert;

  return (
    <div role="alert" className="flex flex-col items-center gap-4 rounded-lg border border-line bg-surface px-6 py-10 text-center">
      <Icon size={36} className="text-danger" aria-hidden />
      <div className="space-y-1">
        <p className="text-heading font-semibold">
          {isConnectionProblem ? t.common.connectionError : t.common.genericError}
        </p>
        {error?.message && <p className="text-label text-ink-muted">{error.message}</p>}
      </div>
      {onRetry && (
        <Button icon={RefreshCw} onClick={onRetry}>
          {t.common.retry}
        </Button>
      )}
    </div>
  );
}
