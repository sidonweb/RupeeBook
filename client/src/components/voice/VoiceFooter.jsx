import { Link } from 'react-router';
import { Check, ClipboardList, Pencil, X } from 'lucide-react';
import Button from '../ui/Button';
import MicButton from './MicButton';
import Composer from './Composer';
import { useLanguage } from '../../i18n/LanguageContext';

function PreviewActions({ entry, saving, onConfirm, onEdit, onCancel, correction }) {
  const { t } = useLanguage();
  const isSale = entry.preview.type === 'sale';
  return (
    <div className="space-y-2">
      <Button size="lg" fullWidth icon={Check} disabled={saving} onClick={() => onConfirm()}>
        {saving ? t.sale.saving : t.sale.confirm}
      </Button>
      <div className={`grid gap-2 ${isSale ? 'grid-cols-2' : 'grid-cols-1'}`}>
        {isSale && (
          <Button variant="secondary" icon={Pencil} disabled={saving} onClick={onEdit}>
            {t.sale.edit}
          </Button>
        )}
        <Button variant="ghost" icon={X} disabled={saving} onClick={onCancel}>
          {t.sale.cancel}
        </Button>
      </div>
      {/* Corrections ("20 nahi, 25 thi") and "haan" work by voice or typing here too. */}
      <div className="flex items-center gap-2 border-t border-line pt-2">
        <MicButton compact status={correction.micStatus} disabled={correction.micDisabled || saving} onPress={correction.onMic} />
        <div className="min-w-0 flex-1">
          <Composer {...correction.composer} disabled={saving || correction.micStatus !== 'idle'} placeholder={t.voice.correctionPlaceholder} />
        </div>
      </div>
    </div>
  );
}

function QuickReplies({ options, onPick, disabled }) {
  if (options.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => (
        <Button key={option.value} variant="secondary" disabled={disabled} className="grow" onClick={() => onPick(option)}>
          {option.label}
        </Button>
      ))}
    </div>
  );
}

function micCaption({ micUnavailable, listening, busy }, t) {
  if (micUnavailable) return t.voice.captionUnavailable;
  if (listening) return t.voice.captionListening;
  if (busy === 'thinking') return t.voice.captionThinking;
  return t.voice.captionIdle;
}

// Bottom of the voice screen, within thumb reach: confirm actions when there is
// a preview, otherwise quick replies + mic + typing.
export default function VoiceFooter({
  entry,
  options,
  busy,
  pending,
  listening,
  micUnavailable,
  onMic,
  onPick,
  onConfirm,
  onEdit,
  onCancel,
  composer,
}) {
  const { t } = useLanguage();
  const micStatus = listening ? 'listening' : busy === 'thinking' ? 'processing' : 'idle';

  if (entry) {
    return (
      <PreviewActions
        entry={entry}
        saving={busy === 'saving'}
        onConfirm={onConfirm}
        onEdit={onEdit}
        onCancel={onCancel}
        correction={{ micStatus, micDisabled: micUnavailable, onMic, composer }}
      />
    );
  }

  return (
    <div className="space-y-3">
      <QuickReplies options={options} onPick={onPick} disabled={Boolean(busy)} />
      <div className="flex items-center justify-center gap-4">
        <MicButton status={micStatus} disabled={micUnavailable || busy === 'saving'} onPress={onMic} />
        <p className="max-w-40 text-label font-semibold text-ink-muted" aria-live="polite">
          {micCaption({ micUnavailable, listening, busy }, t)}
        </p>
      </div>
      <Composer {...composer} disabled={Boolean(busy) || listening} />
      <div className="flex items-center justify-between gap-2">
        <Link to="/sales/new" className="inline-flex min-h-11 items-center gap-1.5 text-label font-semibold text-brand-600">
          <ClipboardList size={18} aria-hidden />
          {t.voice.formEntry}
        </Link>
        {pending && (
          <button type="button" onClick={onCancel} className="inline-flex min-h-11 items-center gap-1 px-2 text-label font-semibold text-ink-muted">
            <X size={16} aria-hidden />
            {t.voice.cancelEntry}
          </button>
        )}
      </div>
    </div>
  );
}
