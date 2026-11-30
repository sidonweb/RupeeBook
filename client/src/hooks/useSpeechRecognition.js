import { useCallback, useEffect, useRef, useState } from 'react';

function getRecognitionConstructor() {
  return window.SpeechRecognition ?? window.webkitSpeechRecognition ?? null;
}

// Why the mic can't be used at all, before anyone taps it.
// Chrome only allows the microphone on https:// or localhost.
export function getRecognitionUnavailableReason() {
  if (!getRecognitionConstructor()) return 'unsupported';
  if (!window.isSecureContext) return 'insecure';
  return null;
}

// Wraps the Web Speech API. A fresh recogniser per attempt avoids stale state
// after errors. Nothing is ever reported as heard unless the browser returned
// text: an attempt that ends silently calls onError('no-speech').
export function useSpeechRecognition({ lang = 'hi-IN', onFinal, onError }) {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const recognitionRef = useRef(null);
  const callbacks = useRef({ onFinal, onError });
  callbacks.current = { onFinal, onError };

  const stop = useCallback(() => recognitionRef.current?.stop(), []);

  const start = useCallback(() => {
    const Recognition = getRecognitionConstructor();
    const unavailable = getRecognitionUnavailableReason();
    if (unavailable) {
      callbacks.current.onError(unavailable);
      return;
    }
    recognitionRef.current?.abort();

    const recognition = new Recognition();
    recognition.lang = lang;
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    let finalText = '';
    let failed = false;

    recognition.onstart = () => setListening(true);
    recognition.onresult = (event) => {
      let liveText = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const piece = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalText += piece;
        else liveText += piece;
      }
      setInterim((finalText + liveText).trim());
    };
    recognition.onerror = (event) => {
      // "aborted" is us calling abort(); not worth telling the user.
      if (event.error === 'aborted') return;
      failed = true;
      callbacks.current.onError(event.error);
    };
    recognition.onend = () => {
      setListening(false);
      setInterim('');
      recognitionRef.current = null;
      const text = finalText.trim();
      if (text) callbacks.current.onFinal(text);
      else if (!failed) callbacks.current.onError('no-speech');
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      callbacks.current.onError('start-failed');
    }
  }, [lang]);

  useEffect(() => () => recognitionRef.current?.abort(), []);

  return { listening, interim, start, stop };
}
