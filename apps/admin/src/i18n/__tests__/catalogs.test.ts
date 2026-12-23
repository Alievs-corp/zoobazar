import { describe, expect, it } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { SUPPORTED_LANGUAGE_CODES } from '../languages'

const LOCALES_DIR = join(__dirname, '..', '..', 'locales')
const PLURAL_SUFFIX = /_(zero|one|two|few|many|other)$/

function flatten(value: unknown, prefix: string, out: Set<string>): Set<string> {
  if (typeof value === 'object' && value !== null) {
    for (const [key, child] of Object.entries(value)) flatten(child, prefix ? prefix + '.' + key : key, out)
  } else {
    out.add(prefix.replace(PLURAL_SUFFIX, ''))
  }
  return out
}

function keysOf(language: string, file: string): Set<string> {
  const raw = readFileSync(join(LOCALES_DIR, language, file), 'utf8')
  return flatten(JSON.parse(raw), '', new Set())
}

describe('locale catalogs', () => {
  const reference = readdirSync(join(LOCALES_DIR, 'en'))

  it('has the same files for every language', () => {
    for (const language of SUPPORTED_LANGUAGE_CODES) {
      expect(readdirSync(join(LOCALES_DIR, language))).toEqual(reference)
    }
  })

  it('has the same keys in every language', () => {
    for (const file of reference) {
      const expected = [...keysOf('en', file)].sort()
      for (const language of SUPPORTED_LANGUAGE_CODES) {
        expect([...keysOf(language, file)].sort(), language + '/' + file).toEqual(expected)
      }
    }
  })
})
