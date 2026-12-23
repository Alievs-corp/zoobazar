import { describe, expect, it } from 'vitest'
import i18n from '..'

describe('document language', () => {
  it('follows the interface language, so uppercase text uses the right rules', async () => {
    await i18n.changeLanguage('ru')
    expect(document.documentElement.lang).toBe('ru')
    await i18n.changeLanguage('en-GB')
    expect(document.documentElement.lang).toBe('en')
    await i18n.changeLanguage('az')
    expect(document.documentElement.lang).toBe('az')
    await i18n.changeLanguage('en')
  })
})
