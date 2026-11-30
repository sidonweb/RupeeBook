import { LoaderCircle } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

export default function LoadingState({ label }) {
  const { t } = useLanguage();
  return (
    <div role="status" className="flex flex-col items-center gap-3 py-16 text-ink-muted">
      <LoaderCircle size={32} className="animate-spin motion-reduce:animate-none" aria-hidden />
      <p>{label ?? t.common.loading}</p>
    </div>
  );
}
