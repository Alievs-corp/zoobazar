import { useMemo, type ReactNode } from 'react';
import { IntlProvider, useTranslations } from 'use-intl';
import az from '../i18n/messages/az.json';
import en from '../i18n/messages/en.json';
import ru from '../i18n/messages/ru.json';
import { useLocale, type Locale } from './locale';

export const CATALOGUES: Readonly<Record<Locale, typeof en>> = { az, en, ru };

export type TranslateValues = Readonly<Record<string, string | number>>;

export type Translate = (key: string, values?: TranslateValues) => string;

function fallback({ key, namespace }: { key: string; namespace?: string }): string {
  return namespace === undefined ? key : `${namespace}.${key}`;
}

export function AppIntlProvider({ children }: { readonly children: ReactNode }) {
  const locale = useLocale();
  return (
    <IntlProvider
      locale={locale}
      messages={CATALOGUES[locale]}
      getMessageFallback={fallback}
      onError={() => undefined}
    >
      {children}
    </IntlProvider>
  );
}

export function useT(namespace?: string): Translate {
  const translate = useTranslations(namespace as never) as unknown as (
    key: string,
    values?: TranslateValues,
  ) => string;
  return useMemo(() => (key, values) => translate(key, values), [translate]);
}
