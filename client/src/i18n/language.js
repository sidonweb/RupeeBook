import { LANGUAGES, strings } from './strings';

// The active language lives here as well as in React state, so plain helpers
// (date/unit formatting, transaction labels) can read it without a hook. The
// app remounts its routes when it changes, so nothing renders a stale value.

const STORAGE_KEY = 'rupeebook.language';

function readStored() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return LANGUAGES.includes(stored) ? stored : 'hi';
  } catch {
    return 'hi';
  }
}

let current = typeof window === 'undefined' ? 'hi' : readStored();

export function getLanguage() {
  return current;
}

export function setLanguage(lang) {
  current = LANGUAGES.includes(lang) ? lang : 'hi';
  try {
    window.localStorage.setItem(STORAGE_KEY, current);
  } catch {
    // Choice just won't survive a reload.
  }
  document.documentElement.lang = current;
}

export function getStrings() {
  return strings[current];
}

// Recognition and synthesis locales for the chosen language.
export function getSpeechLocale() {
  return current === 'en' ? 'en-IN' : 'hi-IN';
}
