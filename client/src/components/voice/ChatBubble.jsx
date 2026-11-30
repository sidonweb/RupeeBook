import { Bot, Keyboard, Mic, Pencil, Volume2 } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

const assistantTones = {
  default: 'border border-line bg-surface',
  danger: 'border border-danger/30 bg-danger-soft',
  success: 'border border-success/30 bg-success-soft',
};

export function AssistantBubble({ children, tone = 'default', onReplay, speaking = false }) {
  const { t } = useLanguage();
  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-700 text-white" aria-hidden>
        <Bot size={18} />
      </span>
      <div className={`max-w-[85%] rounded-lg rounded-tl-sm px-4 py-3 ${assistantTones[tone]}`}>
        {children}
        {onReplay && (
          <button
            type="button"
            onClick={onReplay}
            className={`-mb-1 -ml-2 mt-1 inline-flex min-h-9 items-center gap-1.5 rounded-sm px-2 text-caption font-semibold ${
              speaking ? 'text-brand-600' : 'text-ink-muted'
            } active:bg-sunken`}
          >
            <Volume2 size={16} aria-hidden />
            {speaking ? t.voice.speaking : t.voice.replay}
          </button>
        )}
      </div>
    </div>
  );
}

export function UserBubble({ children, source, live = false, onEdit }) {
  const { t } = useLanguage();
  const SourceIcon = source === 'voice' ? Mic : source === 'typed' ? Keyboard : null;
  return (
    <div className="flex flex-col items-end gap-1">
      <p
        className={`max-w-[85%] rounded-lg rounded-tr-sm bg-brand-50 px-4 py-3 text-brand-800 ${live ? 'italic' : ''}`}
        aria-live={live ? 'polite' : undefined}
      >
        {SourceIcon && <SourceIcon size={14} aria-label={source === 'voice' ? t.voice.spoke : t.voice.typed} className="mr-1.5 inline -translate-y-px text-brand-500" />}
        {children}
        {live && <span className="ml-0.5 inline-block h-4 w-0.5 translate-y-0.5 animate-pulse bg-brand-600 motion-reduce:animate-none" />}
      </p>
      {onEdit && (
        <button type="button" onClick={onEdit} className="inline-flex min-h-9 items-center gap-1 rounded-sm px-2 text-caption font-semibold text-brand-600 active:bg-brand-50">
          <Pencil size={14} aria-hidden />
          {t.voice.fixIt}
        </button>
      )}
    </div>
  );
}

export function TypingDots() {
  return (
    <span className="inline-flex items-center gap-1" aria-hidden>
      {[0, 150, 300].map((delay) => (
        <span key={delay} className="size-2 animate-bounce rounded-full bg-ink-subtle motion-reduce:animate-none" style={{ animationDelay: `${delay}ms` }} />
      ))}
    </span>
  );
}
