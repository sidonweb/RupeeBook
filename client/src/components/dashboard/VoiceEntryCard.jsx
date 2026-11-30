import { Link } from 'react-router';
import { Mic } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

// The main way to add an entry, so it gets the one solid colour block on the page.
export default function VoiceEntryCard() {
  const { t } = useLanguage();
  return (
    <Link
      to="/voice"
      className="flex items-center gap-4 rounded-lg bg-brand-700 p-4 text-white active:bg-brand-800"
    >
      <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-marigold-400 text-ink">
        <Mic size={28} strokeWidth={2.4} aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block text-heading font-bold">{t.dashboard.voiceTitle}</span>
        <span className="block text-label text-brand-100">
          {t.dashboard.voiceExample}
        </span>
      </span>
    </Link>
  );
}
