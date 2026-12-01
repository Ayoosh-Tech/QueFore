import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import en from './en.json';
import ha from './ha.json';

const DICTS = { en, ha };
const STORAGE_KEY = 'quefore_lang';

const LanguageContext = createContext(null);

function lookup(dict, path) {
  return path.split('.').reduce((node, part) => (node && node[part] !== undefined ? node[part] : undefined), dict);
}

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => {
    const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
    return saved && DICTS[saved] ? saved : 'en';
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    try { localStorage.setItem(STORAGE_KEY, lang); } catch { /* storage may be blocked */ }
  }, [lang]);

  // t('queue.minutes', { count: 5 }) -> "5 min". Falls back to English, then to the key itself.
  const t = useCallback(
    (key, vars = {}) => {
      let value = lookup(DICTS[lang], key);
      if (value === undefined) value = lookup(en, key);
      if (typeof value !== 'string') return key;
      return value.replace(/\{\{(\w+)\}\}/g, (_, name) => (vars[name] ?? ''));
    },
    [lang]
  );

  const value = useMemo(() => ({ lang, setLang, t }), [lang, t]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useT() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useT must be used inside LanguageProvider');
  return ctx;
}
