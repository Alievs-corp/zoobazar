import type { Locale } from './locale';

const INTL_LOCALE: Readonly<Record<Locale, string>> = {
  az: 'az',
  en: 'en-GB',
  ru: 'ru',
};

export function formatDate(iso: string | null | undefined, locale: Locale): string {
  if (iso === null || iso === undefined || iso === '') return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  try {
    return new Intl.DateTimeFormat(INTL_LOCALE[locale], { dateStyle: 'medium' }).format(date);
  } catch {
    return iso.slice(0, 10);
  }
}
