import { useCallback, useEffect, useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';

const MUTE_KEY = 'rupeebook.voice.muted';

function readMuted() {
  try {
    return window.localStorage.getItem(MUTE_KEY) === 'true';
  } catch {
    return false;
  }
}

// Hindi mode: a Hindi voice if the phone has one, then Indian English.
// English mode: Indian English, then any English voice.
function pickVoice(voices, lang) {
  const byLang = (test) => voices.find((v) => test(v.lang?.toLowerCase() ?? ''));
  if (lang === 'en') return byLang((l) => l === 'en-in') ?? byLang((l) => l.startsWith('en')) ?? null;
  return byLang((l) => l.startsWith('hi')) ?? byLang((l) => l === 'en-in') ?? null;
}

export function useSpeechSynthesis() {
  const { lang } = useLanguage();
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const [muted, setMuted] = useState(readMuted);
  const [voice, setVoice] = useState(null);
  const [speakingText, setSpeakingText] = useState(null);

  // Voices load asynchronously on Chrome; listen until they arrive.
  useEffect(() => {
    if (!supported) return undefined;
    const update = () => setVoice(pickVoice(window.speechSynthesis.getVoices(), lang));
    update();
    window.speechSynthesis.addEventListener('voiceschanged', update);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', update);
      window.speechSynthesis.cancel();
    };
  }, [supported, lang]);

  const stop = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    setSpeakingText(null);
  }, [supported]);

  // `force` is for the replay button, which should play even when muted.
  const speak = useCallback(
    (text, { force = false } = {}) => {
      if (!supported || !text || (muted && !force)) return;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = voice?.lang ?? (lang === 'en' ? 'en-IN' : 'hi-IN');
      if (voice) utterance.voice = voice;
      utterance.rate = 0.95;
      utterance.onend = () => setSpeakingText(null);
      utterance.onerror = () => setSpeakingText(null);
      setSpeakingText(text);
      window.speechSynthesis.speak(utterance);
    },
    [supported, muted, voice, lang],
  );

  const toggleMute = useCallback(() => {
    setMuted((current) => {
      const next = !current;
      try {
        window.localStorage.setItem(MUTE_KEY, String(next));
      } catch {
        // Preference just won't persist.
      }
      if (next) window.speechSynthesis?.cancel();
      return next;
    });
  }, []);

  return { supported, muted, toggleMute, speak, stop, speakingText };
}
