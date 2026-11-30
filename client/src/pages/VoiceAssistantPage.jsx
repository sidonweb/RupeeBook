import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, MicOff, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { useVoiceAssistant } from '../hooks/useVoiceAssistant';
import { getRecognitionUnavailableReason, useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis';
import ConversationView from '../components/voice/ConversationView';
import VoiceFooter from '../components/voice/VoiceFooter';
import SaleForm, { saleFormFromPreview } from '../components/sales/SaleForm';
import IconButton from '../components/ui/IconButton';
import Sheet from '../components/ui/Sheet';
import { useLanguage } from '../i18n/LanguageContext';
import { getSpeechLocale } from '../i18n/language';

export default function VoiceAssistantPage() {
  const { t } = useLanguage();
  const speech = useSpeechSynthesis();
  const assistant = useVoiceAssistant({ onReply: speech.speak });
  const [draftText, setDraftText] = useState('');
  const [editForm, setEditForm] = useState(null);
  const composerRef = useRef(null);
  const bottomRef = useRef(null);
  const micUnavailable = getRecognitionUnavailableReason();

  const recognition = useSpeechRecognition({
    lang: getSpeechLocale(),
    onFinal: (text) => assistant.send(text, { source: 'voice' }),
    onError: (code) => assistant.reportSpeechError(code),
  });

  useEffect(() => {
    // On an empty chat stay at the top, where the mic notice and examples are.
    if (assistant.messages.length === 0 && !recognition.interim) return;
    bottomRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }, [assistant.messages.length, assistant.busy, recognition.interim]);

  function toggleMic() {
    if (recognition.listening) {
      recognition.stop();
      return;
    }
    // Don't let the app's own voice be picked up as the user's answer.
    speech.stop();
    recognition.start();
  }

  function sendTyped(text) {
    assistant.send(text, { source: 'typed' });
    setDraftText('');
  }

  function editLast() {
    const text = assistant.editLastMessage();
    if (text === null) return;
    setDraftText(text);
    composerRef.current?.focus();
  }

  async function submitEdit(sale) {
    await assistant.applyEdit(sale);
    setEditForm(null);
  }

  return (
    <div className="flex h-dvh flex-col bg-page">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-lg items-center gap-1 px-2 py-1.5 md:max-w-2xl">
          <Link to="/" aria-label={t.voice.back} className="flex size-12 items-center justify-center rounded-md text-ink-muted active:bg-sunken md:hidden">
            <ArrowLeft size={24} aria-hidden />
          </Link>
          <h1 className="flex-1 px-2 text-heading font-bold">{t.voice.title}</h1>
          {speech.supported && (
            <IconButton
              icon={speech.muted ? VolumeX : Volume2}
              label={speech.muted ? t.voice.unmute : t.voice.mute}
              aria-pressed={speech.muted}
              onClick={speech.toggleMute}
              className={speech.muted ? 'text-danger' : ''}
            />
          )}
          <IconButton
            icon={RotateCcw}
            label={t.voice.newChat}
            disabled={Boolean(assistant.busy)}
            onClick={() => {
              speech.stop();
              assistant.reset();
            }}
          />
        </div>
      </header>

      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-lg space-y-4 px-4 py-5 md:max-w-2xl">
          {micUnavailable && (
            <p role="status" className="rounded-lg border border-warning/30 bg-warning-soft px-4 py-3 text-label">
              <span className="flex items-center gap-2 font-semibold text-warning">
                <MicOff size={18} aria-hidden />
                {t.voice.micUnavailable}
              </span>
              {t.voice.speechErrors[micUnavailable]}{' '}
              <Link to="/sales/new" className="font-semibold text-brand-600 underline">
                {t.voice.formEntryLink}
              </Link>
            </p>
          )}
          <ConversationView
            messages={assistant.messages}
            interim={recognition.interim}
            busy={assistant.busy}
            speakingText={speech.speakingText}
            onReplay={speech.supported ? (text) => speech.speak(text, { force: true }) : undefined}
            onEditLast={editLast}
            onExample={(phrase) => assistant.send(phrase, { source: 'typed' })}
          />
          <div ref={bottomRef} />
        </div>
      </main>

      <footer className="border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto max-w-lg px-4 py-3 md:max-w-2xl">
          <VoiceFooter
            entry={assistant.entry}
            options={assistant.options}
            busy={assistant.busy}
            pending={assistant.pending}
            listening={recognition.listening}
            micUnavailable={Boolean(micUnavailable)}
            onMic={toggleMic}
            onPick={(option) => assistant.send(option.value, { label: option.label, source: 'choice' })}
            onConfirm={assistant.confirm}
            onEdit={() => setEditForm(saleFormFromPreview(assistant.entry.preview))}
            onCancel={assistant.cancel}
            composer={{ value: draftText, onChange: setDraftText, onSend: sendTyped, inputRef: composerRef }}
          />
        </div>
      </footer>

      <Sheet open={editForm !== null} onClose={() => setEditForm(null)} title={t.sale.editTitle}>
        {editForm && <SaleForm form={editForm} setForm={setEditForm} onSubmit={submitEdit} submitLabel={t.sale.checkEdit} />}
      </Sheet>
    </div>
  );
}
