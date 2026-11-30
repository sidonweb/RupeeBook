import { LoaderCircle, Mic, Square } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

const appearance = {
  idle: { icon: Mic, labelKey: 'micStart', className: 'bg-marigold-400 text-ink active:bg-marigold-500' },
  listening: { icon: Square, labelKey: 'micStop', className: 'bg-danger text-white animate-listening motion-reduce:animate-none' },
  processing: { icon: LoaderCircle, labelKey: 'micBusy', className: 'bg-sunken text-ink-muted' },
};

// `compact` is the 48px version used next to the typing box under a preview.
export default function MicButton({ status, disabled, onPress, compact = false }) {
  const { t } = useLanguage();
  const { icon: Icon, labelKey, className } = appearance[status] ?? appearance.idle;
  const label = t.voice[labelKey];
  const busy = status === 'processing';

  return (
    <button
      type="button"
      onClick={onPress}
      disabled={disabled || busy}
      aria-label={label}
      aria-pressed={status === 'listening'}
      className={`flex shrink-0 items-center justify-center rounded-full disabled:opacity-60 ${compact ? 'size-12' : 'size-20 shadow-raised'} ${className}`}
    >
      <Icon
        size={compact ? 22 : status === 'listening' ? 28 : 36}
        strokeWidth={2.4}
        fill={status === 'listening' ? 'currentColor' : 'none'}
        aria-hidden
        className={busy ? 'animate-spin motion-reduce:animate-none' : ''}
      />
    </button>
  );
}
