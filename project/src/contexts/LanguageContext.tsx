import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react';
import en from '@/i18n/en.json';
import am from '@/i18n/am.json';
import type { Language } from '@/types';

type Dict = typeof en;

const dictionaries: Record<Language, Dict> = { en, am };

interface LanguageContextValue {
  lang: Language;
  t: Dict;
  toggleLang: () => void;
  setLang: (lang: Language) => void;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Language>('en');

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const toggleLang = useCallback(() => {
    setLang((prev) => (prev === 'en' ? 'am' : 'en'));
  }, []);

  return (
    <LanguageContext.Provider value={{ lang, t: dictionaries[lang], toggleLang, setLang }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
