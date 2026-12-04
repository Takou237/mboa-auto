import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { detectDeviceLanguage } from '../i18n/locale';
import { translations, type TranslationDict } from '../i18n/translations';
import { storageService } from '../services/storage';
import type { Lang } from '../types';

interface LanguageContextValue {
  lang: Lang;
  setLang: (next: Lang) => Promise<void>;
  t: TranslationDict;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => detectDeviceLanguage());

  useEffect(() => {
    storageService
      .getLanguage()
      .then((saved) => {
        if (saved) {
          setLangState(saved);
        }
      })
      .catch(() => {});
  }, []);

  const setLang = useCallback(async (next: Lang) => {
    setLangState(next);
    await storageService.setLanguage(next);
  }, []);

  const t = useMemo(() => translations[lang], [lang]);

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
}
