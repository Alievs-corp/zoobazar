import type { FieldErrors, FieldValues } from 'react-hook-form'

export function getFieldError(errors: FieldErrors<FieldValues>, name: string): string | undefined {
  let current: unknown = errors
  for (const part of name.split('.')) {
    if (typeof current !== 'object' || current === null) return undefined
    current = (current as Record<string, unknown>)[part]
  }
  if (typeof current === 'object' && current !== null && 'message' in current) {
    const message = (current as { message: unknown }).message
    return typeof message === 'string' ? message : undefined
  }
  return undefined
}

export const LOCALES = ['az', 'en', 'ru'] as const
export type Locale = (typeof LOCALES)[number]

export function emptyLocalized(): Record<Locale, string> {
  return { az: '', en: '', ru: '' }
}
