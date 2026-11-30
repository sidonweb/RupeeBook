import { SendHorizontal } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

// Typing fallback, always available: for unsupported browsers, noisy shops, or
// fixing a mis-heard sentence. Controlled by the page so "fix this" can fill it.
export default function Composer({ value, onChange, onSend, disabled, inputRef, placeholder }) {
  const { t } = useLanguage();
  function submit(event) {
    event.preventDefault();
    if (value.trim()) onSend(value);
  }

  return (
    <form onSubmit={submit} className="flex items-center gap-2">
      <label htmlFor="voice-composer" className="sr-only">
        {t.voice.composerLabel}
      </label>
      <input
        id="voice-composer"
        ref={inputRef}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder ?? t.voice.composerPlaceholder}
        autoComplete="off"
        enterKeyHint="send"
        className="block min-h-12 w-full min-w-0 rounded-md border border-line-strong bg-surface px-3.5 placeholder:text-ink-subtle focus:border-brand-500 focus:ring-3 focus:ring-brand-100 focus:outline-none"
      />
      <button
        type="submit"
        aria-label={t.voice.send}
        disabled={disabled || !value.trim()}
        className="flex size-12 shrink-0 items-center justify-center rounded-md bg-brand-700 text-white active:bg-brand-800 disabled:opacity-40"
      >
        <SendHorizontal size={22} aria-hidden />
      </button>
    </form>
  );
}
