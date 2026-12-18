export interface AppLanguage {
  code: string
  nativeName: string
  englishName: string
}

export const SUPPORTED_LANGUAGE_CODES = ['az', 'en', 'ru'] as const
export type LanguageCode = (typeof SUPPORTED_LANGUAGE_CODES)[number]

export const DEFAULT_LANGUAGE: LanguageCode = 'az'

export const APP_LANGUAGES: AppLanguage[] = [
  { code: 'az', nativeName: 'Azərbaycanca', englishName: 'Azerbaijani' },
  { code: 'en', nativeName: 'English', englishName: 'English' },
  { code: 'ru', nativeName: 'Русский', englishName: 'Russian' },
]
