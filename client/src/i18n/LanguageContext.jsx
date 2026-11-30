import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { strings } from './strings';
import { getLanguage, setLanguage } from './language';

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(getLanguage);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const changeLanguage = useCallback((next) => {
    setLanguage(next);
    setLang(getLanguage());
  }, []);

  const value = useMemo(() => ({ lang, t: strings[lang], setLanguage: changeLanguage }), [lang, changeLanguage]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

// { lang, t, setLanguage }: `t` is the strings object for the current language.
export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used inside LanguageProvider');
  return context;
}
