import { useSyncExternalStore } from 'react';
import { getLocales } from 'expo-localization';
import { deviceStore } from './storage';

export const LOCALES = ['az', 'en', 'ru'] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'az';

const STORAGE_KEY = 'locale';

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}

export interface LocaleInputs {
  readonly stored: string | null | undefined;
  readonly languages: readonly { readonly languageCode?: string | null }[];
}

export function resolveLocale(inputs: LocaleInputs): Locale {
  if (isLocale(inputs.stored)) return inputs.stored;
  for (const language of inputs.languages) {
    const tag = language.languageCode?.toLowerCase();
    if (isLocale(tag)) return tag;
  }
  return DEFAULT_LOCALE;
}

function fromDevice(): Locale {
  return resolveLocale({
    stored: deviceStore.getString(STORAGE_KEY),
    languages: getLocales(),
  });
}

let current: Locale = fromDevice();
const listeners = new Set<() => void>();

export function currentLocale(): Locale {
  return current;
}

export function setLocale(next: Locale): void {
  deviceStore.set(STORAGE_KEY, next);
  if (next === current) return;
  current = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function useLocale(): Locale {
  return useSyncExternalStore(subscribe, currentLocale, currentLocale);
}
