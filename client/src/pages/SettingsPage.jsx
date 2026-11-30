import { Check, Languages } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import Panel from '../components/ui/Panel';
import { useLanguage } from '../i18n/LanguageContext';

function LanguageOption({ code, title, detail, selected, onSelect }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      lang={code}
      onClick={() => onSelect(code)}
      className={`flex w-full items-center gap-3 rounded-lg border-2 px-4 py-4 text-left ${
        selected ? 'border-brand-700 bg-brand-50' : 'border-line bg-surface active:bg-sunken'
      }`}
    >
      <span className="min-w-0 flex-1">
        <span className="block text-heading font-bold">{title}</span>
        <span className="block text-label text-ink-muted">{detail}</span>
      </span>
      <span
        className={`flex size-7 shrink-0 items-center justify-center rounded-full border-2 ${
          selected ? 'border-brand-700 bg-brand-700 text-white' : 'border-line-strong'
        }`}
        aria-hidden
      >
        {selected && <Check size={16} strokeWidth={3} />}
      </span>
    </button>
  );
}

export default function SettingsPage() {
  const { lang, t, setLanguage } = useLanguage();

  return (
    <div className="space-y-5">
      <PageHeader title={t.settings.title} />
      <Panel as="section" aria-labelledby="language-heading" className="space-y-3 p-4">
        <div>
          <h2 id="language-heading" className="flex items-center gap-2 text-heading font-bold">
            <Languages size={20} aria-hidden className="text-brand-600" />
            {t.settings.language}
          </h2>
          <p className="text-label text-ink-muted">{t.settings.languageHint}</p>
        </div>
        <div role="radiogroup" aria-labelledby="language-heading" className="space-y-2">
          <LanguageOption code="hi" title={t.settings.hindi} detail={t.settings.hindiDetail} selected={lang === 'hi'} onSelect={setLanguage} />
          <LanguageOption code="en" title={t.settings.english} detail={t.settings.englishDetail} selected={lang === 'en'} onSelect={setLanguage} />
        </div>
        <p className="rounded-md bg-sunken px-3 py-2 text-label text-ink-muted">{t.settings.voiceNote}</p>
      </Panel>
    </div>
  );
}
