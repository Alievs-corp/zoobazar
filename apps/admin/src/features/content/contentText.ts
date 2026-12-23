import { LOCALES, emptyLocalized, type Locale } from '@/components/common/formUtils'

export type LocalizedDraft = Record<Locale, string>

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function readText(value: unknown): LocalizedDraft {
  const draft = emptyLocalized()
  if (typeof value === 'string') {
    draft.az = value
    return draft
  }
  if (!isRecord(value)) return draft
  for (const locale of LOCALES) {
    const entry = value[locale]
    if (typeof entry === 'string') draft[locale] = entry
  }
  return draft
}

export function writeText(draft: LocalizedDraft): Partial<Record<Locale, string>> | undefined {
  const text: Partial<Record<Locale, string>> = {}
  for (const locale of LOCALES) {
    const value = draft[locale].trim()
    if (value !== '') text[locale] = value
  }
  return Object.keys(text).length === 0 ? undefined : text
}

export function resolveText(value: unknown, locale: Locale): string | null {
  if (typeof value === 'string') return value.trim() === '' ? null : value
  if (!isRecord(value)) return null
  const order: Locale[] = [locale, 'az', 'en', 'ru']
  for (const candidate of order) {
    const entry = value[candidate]
    if (typeof entry === 'string' && entry.trim() !== '') return entry
  }
  return null
}

export function missingLocales(value: unknown): Locale[] {
  if (typeof value === 'string') return value.trim() === '' ? [...LOCALES] : []
  const draft = readText(value)
  return LOCALES.filter((locale) => draft[locale].trim() === '')
}

export function readList(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}

export function readString(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

export function isRecordValue(value: unknown): value is Record<string, unknown> {
  return isRecord(value)
}

function isLocalizedObject(value: Record<string, unknown>): boolean {
  const keys = Object.keys(value)
  return keys.length > 0 && keys.every((key) => (LOCALES as readonly string[]).includes(key))
}

export function missingTranslations(payload: unknown): Locale[] {
  const missing = new Set<Locale>()
  const visit = (value: unknown) => {
    if (Array.isArray(value)) {
      value.forEach(visit)
      return
    }
    if (!isRecord(value)) return
    if (isLocalizedObject(value)) {
      missingLocales(value).forEach((locale) => missing.add(locale))
      return
    }
    Object.values(value).forEach(visit)
  }
  visit(payload)
  return LOCALES.filter((locale) => missing.has(locale))
}
