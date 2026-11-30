import { useCallback, useRef, useState } from 'react';
import { useSessionState } from './useSessionState';
import { sendAssistantMessage } from '../services/assistantApi';
import { commitEntry } from '../services/salesApi';
import { useLanguage } from '../i18n/LanguageContext';

const STORAGE_KEY = 'rupeebook.voice.conversation';
const EMPTY = { messages: [], pending: null, entry: null, options: [] };

let messageCounter = 0;
const newId = () => `${Date.now().toString(36)}-${(messageCounter += 1)}`;

// Messages the app itself shows (the server's replies arrive already translated).
// The pending entry is always kept, whatever went wrong.
function turnErrorText(error, v) {
  return error.code === 'NETWORK' ? v.turnNetwork : v.turnServer;
}

function saveErrorText(error, v) {
  switch (error.code) {
    case 'NETWORK':
      return v.saveNetwork;
    case 'INSUFFICIENT_STOCK':
      return v.saveStock(error.details?.productName ?? '', error.details?.available);
    case 'PAYMENT_EXCEEDS_BALANCE':
    case 'NOTHING_DUE':
      return v.saveBalanceChanged;
    default:
      return v.saveGeneric;
  }
}

// Conversation state for the voice screen. `pending` is the server's half-built
// entry and is echoed back each turn; `entry` is the preview awaiting confirmation.
// Everything lives in sessionStorage, so a refresh mid-entry loses nothing.
export function useVoiceAssistant({ onReply }) {
  const { lang, t } = useLanguage();
  const v = t.voice;
  const [conversation, setConversation] = useSessionState(STORAGE_KEY, EMPTY);
  const [busy, setBusy] = useState(null); // 'thinking' | 'saving' | null
  const latest = useRef(conversation);
  latest.current = conversation;
  const replyRef = useRef(onReply);
  replyRef.current = onReply;
  // A ref, not the busy state: three quick taps all run before React re-renders,
  // so a state check would let every one of them through.
  const inFlight = useRef(false);

  const runExclusive = useCallback(async (kind, task) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(kind);
    try {
      await task();
    } finally {
      inFlight.current = false;
      setBusy(null);
    }
  }, []);

  const append = useCallback(
    (message, changes = {}) => setConversation((c) => ({ ...c, ...changes, messages: [...c.messages, message] })),
    [setConversation],
  );

  const say = useCallback(
    (text, extra = {}, changes = {}) => {
      append({ id: newId(), role: 'assistant', text, ...extra }, changes);
      replyRef.current?.(text);
    },
    [append],
  );

  // Callers hold the lock already (confirm button, or a spoken "haan" inside send).
  const saveEntry = useCallback(
    async (commit) => {
      setBusy('saving');
      try {
        const result = await commitEntry(commit, lang);
        say(result.reply, { tone: 'success', savedTransactionId: result.transaction.id }, { pending: null, entry: null, options: [] });
      } catch (error) {
        say(saveErrorText(error, v), { tone: 'danger' });
      }
    },
    [say, lang, v],
  );

  const confirm = useCallback(() => {
    const commit = latest.current.entry?.commit;
    if (commit) runExclusive('saving', () => saveEntry(commit));
  }, [runExclusive, saveEntry]);

  const handleResponse = useCallback(
    async (response) => {
      if (response.state === 'confirm') {
        setConversation((c) => ({ ...c, pending: response.pending }));
        await saveEntry(response.commit);
        return;
      }
      const entry = response.preview ? { preview: response.preview, commit: response.commit } : null;
      say(
        response.reply,
        {
          tone: response.state === 'error' ? 'danger' : undefined,
          understood: response.state === 'clarification' ? response.understood : undefined,
          preview: response.preview,
        },
        { pending: response.pending, entry, options: response.options ?? [] },
      );
    },
    [saveEntry, say, setConversation],
  );

  // `label` is what the bubble shows when the value is a quick-reply token like "#payment:full".
  const send = useCallback(
    async (text, { source = 'typed', label } = {}) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      await runExclusive('thinking', async () => {
        const { pending, entry } = latest.current;
        append(
          { id: newId(), role: 'user', text: label ?? trimmed, raw: trimmed, source, pendingBefore: pending, entryBefore: entry },
          { options: [] },
        );
        try {
          await handleResponse(await sendAssistantMessage({ text: trimmed, pending, lang }));
        } catch (error) {
          say(turnErrorText(error, v), { tone: 'danger' }, { options: [{ label: v.resend, value: trimmed, retry: true }] });
        }
      });
    },
    [append, handleResponse, runExclusive, say, lang, v],
  );

  // The manual edit sheet changed the previewed sale.
  const applyEdit = useCallback(
    (sale) =>
      runExclusive('thinking', async () => {
        append({ id: newId(), role: 'user', text: v.editedViaForm, source: 'form' }, { options: [] });
        try {
          await handleResponse(await sendAssistantMessage({ edit: sale, pending: latest.current.pending, lang }));
        } catch (error) {
          say(turnErrorText(error, v), { tone: 'danger' });
        }
      }),
    [append, handleResponse, runExclusive, say, lang, v],
  );

  const cancel = useCallback(() => {
    if (!latest.current.pending) return;
    say(v.cancelled, {}, { pending: null, entry: null, options: [] });
  }, [say, v]);

  // Rewind to just before the last thing the user said and return its text for editing.
  const editLastMessage = useCallback(() => {
    const { messages } = latest.current;
    let index = messages.length - 1;
    while (index >= 0 && !(messages[index].role === 'user' && messages[index].source !== 'form')) index -= 1;
    if (index < 0 || inFlight.current) return null;
    const message = messages[index];
    setConversation({
      messages: messages.slice(0, index),
      pending: message.pendingBefore ?? null,
      entry: message.entryBefore ?? null,
      options: [],
    });
    return message.raw ?? message.text;
  }, [setConversation]);

  const reportSpeechError = useCallback(
    (code) => say(v.speechErrors[code] ?? v.speechErrors.default, { tone: 'danger', speechError: code }),
    [say, v],
  );

  const reset = useCallback(() => setConversation(EMPTY), [setConversation]);

  return { ...conversation, busy, send, confirm, cancel, applyEdit, editLastMessage, reportSpeechError, reset };
}
