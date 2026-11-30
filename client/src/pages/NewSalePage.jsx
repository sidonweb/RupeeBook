import { useRef, useState } from 'react';
import { Check, CircleCheck, House, Pencil, Plus, X } from 'lucide-react';
import { useSessionState } from '../hooks/useSessionState';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis';
import { previewSale, commitEntry } from '../services/salesApi';
import SaleForm, { EMPTY_SALE_FORM } from '../components/sales/SaleForm';
import SalePreviewCard from '../components/sales/SalePreviewCard';
import Button, { ButtonLink } from '../components/ui/Button';
import PageHeader from '../components/PageHeader';
import { useLanguage } from '../i18n/LanguageContext';

const DRAFT_KEY = 'rupeebook.manualSale';
const EMPTY_DRAFT = { step: 'form', form: EMPTY_SALE_FORM, preview: null, commit: null, reply: null };

function saveErrorText(error, e) {
  if (error.code === 'NETWORK') return e.saveNetwork;
  if (error.code === 'INSUFFICIENT_STOCK') return e.saveStock(error.details?.available);
  return e.saveGeneric;
}

// Manual sale: form → server preview → explicit confirm → saved. Same endpoints
// and accounting service as voice entry. The draft survives a page refresh.
export default function NewSalePage() {
  const { t, lang } = useLanguage();
  const [draft, setDraft] = useSessionState(DRAFT_KEY, EMPTY_DRAFT);
  const [saving, setSaving] = useState(false);
  // Ref guard: quick double taps both run before `saving` re-renders.
  const savingRef = useRef(false);
  const [saveError, setSaveError] = useState(null);
  const { speak } = useSpeechSynthesis();

  const setForm = (update) => setDraft((d) => ({ ...d, form: typeof update === 'function' ? update(d.form) : update }));

  async function showPreview(input) {
    const { preview, requestId } = await previewSale(input);
    setDraft((d) => ({ ...d, step: 'preview', preview, commit: { endpoint: 'sales', body: { ...input, requestId } } }));
    setSaveError(null);
  }

  async function confirm() {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setSaveError(null);
    try {
      const result = await commitEntry(draft.commit, lang);
      setDraft((d) => ({ ...d, step: 'done', reply: result.reply }));
      speak(result.reply);
    } catch (error) {
      setSaveError(saveErrorText(error, t.sale.errors));
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  if (draft.step === 'done') {
    return (
      <div className="space-y-5">
        <div role="status" className="flex flex-col items-center gap-3 rounded-lg border border-success/30 bg-success-soft px-5 py-8 text-center">
          <CircleCheck size={40} className="text-success" aria-hidden />
          <p className="text-heading font-bold">{draft.reply}</p>
        </div>
        <Button size="lg" fullWidth icon={Plus} onClick={() => setDraft(EMPTY_DRAFT)}>
          {t.sale.another}
        </Button>
        <ButtonLink to="/" variant="secondary" fullWidth icon={House} onClick={() => setDraft(EMPTY_DRAFT)}>
          {t.sale.home}
        </ButtonLink>
      </div>
    );
  }

  if (draft.step === 'preview') {
    return (
      <div className="space-y-4">
        <PageHeader title={t.sale.reviewTitle} subtitle={t.sale.reviewSubtitle} />
        <SalePreviewCard preview={draft.preview} />
        {saveError && (
          <p role="alert" className="rounded-md bg-danger-soft px-3 py-2 text-label text-danger">
            {saveError}
          </p>
        )}
        <Button size="lg" fullWidth icon={Check} disabled={saving} onClick={confirm}>
          {saving ? t.sale.saving : t.sale.confirm}
        </Button>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" icon={Pencil} disabled={saving} onClick={() => setDraft((d) => ({ ...d, step: 'form' }))}>
            {t.sale.edit}
          </Button>
          <Button variant="ghost" icon={X} disabled={saving} onClick={() => setDraft(EMPTY_DRAFT)}>
            {t.sale.cancel}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader title={t.sale.formTitle} subtitle={t.sale.formSubtitle} />
      <SaleForm form={draft.form} setForm={setForm} onSubmit={showPreview} />
    </div>
  );
}
