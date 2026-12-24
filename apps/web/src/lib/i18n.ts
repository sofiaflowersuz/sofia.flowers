import { useMemo } from 'react';
import { ApiError } from './api';
import { createStore } from './store';
import { type Lang, texts } from './texts';

const store = createStore<Lang>('sofia.lang', 'uz', (saved) => (saved === 'ru' ? 'ru' : 'uz'));
const applyLang = () => void (document.documentElement.lang = store.get());
applyLang();

export function toggleLang(): void {
  store.set(store.get() === 'uz' ? 'ru' : 'uz');
  applyLang();
}

const NBSP = '\u00a0';
export const groupDigits = (value: number) => String(value).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);

const MONTHS = {
  uz: ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'],
  ru: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
};
const ruPlural = new Intl.PluralRules('ru');

export function useI18n() {
  const lang = store.use();
  return useMemo(() => {
    const t = texts[lang];
    return {
      lang,
      t,
      money: (value: number) => `${groupDigits(value)}${NBSP}${t.common.currency}`,
      points: (value: number) => {
        const form = ruPlural.select(Math.abs(value));
        const word = lang === 'uz' ? 'ball' : form === 'one' ? 'балл' : form === 'few' ? 'балла' : 'баллов';
        return `${groupDigits(value)}${NBSP}${word}`;
      },
      /** "2026-12-24" or a full timestamp to "24-dekabr" / "24 декабря". */
      day: (iso: string) => {
        const date = new Date(iso.length === 10 ? `${iso}T00:00:00Z` : new Date(iso).getTime() + 5 * 3_600_000);
        const month = MONTHS[lang][date.getUTCMonth()]!;
        return lang === 'uz' ? `${date.getUTCDate()}-${month}` : `${date.getUTCDate()} ${month}`;
      },
      name: (item: { nameUz: string; nameRu: string }) => (lang === 'uz' ? item.nameUz : item.nameRu),
      error: (error: unknown) => {
        const code = error instanceof ApiError ? error.code : 'unknown';
        return code in t.errors ? t.errors[code as keyof typeof t.errors] : t.errors.unknown;
      },
    };
  }, [lang]);
}
