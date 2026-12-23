import { describe, expect, it } from 'vitest'
import { mockContentBlocks } from '@/mocks/content'
import type { ContentBlock, ContentType } from '@/types/content'
import {
  DRAFT_ID,
  blockToForm,
  blockToInput,
  draftBlock,
  contentFormSchema,
  emptyContentForm,
  formToInput,
  fromLocalInput,
  isWebAddress,
  toLocalInput,
  type ContentFormValues,
} from '../contentForm'
import { missingLocales, missingTranslations, readText, resolveText, writeText } from '../contentText'

function issues(type: ContentType, values: ContentFormValues): Array<{ path: string; message: string }> {
  const result = contentFormSchema(type).safeParse(values)
  return result.success ? [] : result.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message }))
}

function blockOf(type: ContentType): ContentBlock {
  const found = mockContentBlocks().find((block) => block.type === type)
  if (found === undefined) throw new Error(type)
  return found
}

describe('content text', () => {
  it('reads a plain string as Azerbaijani and keeps known languages only', () => {
    expect(readText('Salam')).toEqual({ az: 'Salam', en: '', ru: '' })
    expect(readText({ en: 'Hi', de: 'Hallo' })).toEqual({ az: '', en: 'Hi', ru: '' })
    expect(readText(5)).toEqual({ az: '', en: '', ru: '' })
  })

  it('writes only the filled languages, trimmed, and nothing when all are empty', () => {
    expect(writeText({ az: ' Salam ', en: '', ru: 'Привет' })).toEqual({ az: 'Salam', ru: 'Привет' })
    expect(writeText({ az: ' ', en: '', ru: '' })).toBeUndefined()
  })

  it('resolves the language, then az, en, ru, like the app', () => {
    const text = { az: 'Salam', en: '', ru: 'Привет' }
    expect(resolveText(text, 'ru')).toBe('Привет')
    expect(resolveText(text, 'en')).toBe('Salam')
    expect(resolveText({ ru: 'Привет' }, 'en')).toBe('Привет')
    expect(resolveText('Hi', 'ru')).toBe('Hi')
    expect(resolveText({ az: ' ' }, 'az')).toBeNull()
  })

  it('lists the languages a text is missing', () => {
    expect(missingLocales({ az: 'Salam', en: 'Hi' })).toEqual(['ru'])
    expect(missingLocales('Salam')).toEqual([])
  })
})

describe('content form', () => {
  it('accepts web addresses only', () => {
    expect(isWebAddress('https://zoobazar.az')).toBe(true)
    expect(isWebAddress(' HTTP://x.az')).toBe(true)
    expect(isWebAddress('https:')).toBe(false)
    expect(isWebAddress('javascript:alert(1)')).toBe(false)
  })

  it('needs the Azerbaijani text of required fields only for the block being edited', () => {
    const values = emptyContentForm()
    expect(issues('HERO', values)).toEqual([{ path: 'hero.headline.az', message: 'validation.required' }])
    expect(issues('ANNOUNCEMENT', values)).toEqual([{ path: 'announcement.message.az', message: 'validation.required' }])
    values.hero.headline.az = 'Yeni'
    expect(issues('HERO', values)).toEqual([])
  })

  it('requires a page address and checks every key shape', () => {
    const values = emptyContentForm()
    values.page.title.az = 'Haqqımızda'
    values.page.body.az = 'Mətn'
    expect(issues('PAGE', values)).toEqual([{ path: 'key', message: 'validation.required' }])
    values.key = 'About Us'
    expect(issues('PAGE', values)).toEqual([{ path: 'key', message: 'validation.slug' }])
    values.key = 'about-us'
    expect(issues('PAGE', values)).toEqual([])
  })

  it('checks shelf size, image and link addresses', () => {
    const values = emptyContentForm()
    values.shelf.title.az = 'Yeni'
    values.shelf.size = 21
    expect(issues('SHELF', values)).toEqual([{ path: 'shelf.size', message: 'validation.shelfSize' }])

    values.hero.headline.az = 'Yeni'
    values.hero.imageUrl = 'ftp://cdn/a.png'
    expect(issues('HERO', values)).toEqual([{ path: 'hero.imageUrl', message: 'validation.url' }])

    values.footer.links = [{ label: { az: 'Haqqımızda', en: '', ru: '' }, url: 'javascript:alert(1)' }]
    expect(issues('FOOTER', values)).toEqual([{ path: 'footer.links.0.url', message: 'validation.url' }])
  })

  it('needs marquee text in one of the strips', () => {
    const values = emptyContentForm()
    expect(issues('MARQUEE', values)).toEqual([{ path: 'marquee.dark', message: 'validation.marqueeEmpty' }])
    values.marquee.blue = [{ text: { az: 'TƏZƏ', en: '', ru: '' } }]
    expect(issues('MARQUEE', values)).toEqual([])
  })

  it('refuses a schedule that ends before it starts', () => {
    const values = emptyContentForm()
    values.announcement.message.az = 'Salam'
    values.startsAt = '2027-01-10T10:00'
    values.endsAt = '2027-01-10T09:00'
    expect(issues('ANNOUNCEMENT', values)).toEqual([{ path: 'endsAt', message: 'validation.endsAfterStart' }])
    values.endsAt = ''
    expect(issues('ANNOUNCEMENT', values)).toEqual([])
  })

  it('converts schedule times between the input and ISO', () => {
    const iso = fromLocalInput('2027-01-10T09:30')
    expect(iso).not.toBeNull()
    expect(toLocalInput(iso)).toBe('2027-01-10T09:30')
    expect(fromLocalInput('')).toBeNull()
    expect(fromLocalInput('not a date')).toBeNull()
    expect(toLocalInput(null)).toBe('')
  })

  it.each(['HERO', 'SHELF', 'MARQUEE', 'ANNOUNCEMENT', 'FOOTER', 'PAGE'] as const)(
    'round-trips a %s block through the form',
    (type) => {
      const block = blockOf(type)
      const values = blockToForm(block)
      expect(issues(type, values)).toEqual([])
      const input = formToInput(type, values)
      expect(input.payload).toEqual(block.payload)
      expect(input.key).toBe(block.key)
      expect(input.active).toBe(block.active)
      expect(input.startsAt).toBe(block.startsAt === null ? null : new Date(block.startsAt).toISOString())
    },
  )

  it('drops empty optional fields and blank list items from the payload', () => {
    const values = emptyContentForm()
    values.hero.headline = { az: 'Yeni', en: ' ', ru: '' }
    values.marquee.dark = [{ text: { az: '', en: '', ru: '' } }, { text: { az: 'A', en: '', ru: '' } }]
    expect(formToInput('HERO', values)).toEqual({
      type: 'HERO',
      payload: { headline: { az: 'Yeni' } },
      active: true,
      startsAt: null,
      endsAt: null,
    })
    expect(formToInput('MARQUEE', values).payload).toEqual({ dark: [{ az: 'A' }], blue: [] })
  })
})

describe('translations and drafts', () => {
  it('finds missing languages anywhere in a payload', () => {
    expect(missingTranslations({ headline: { az: 'A', en: 'B', ru: 'C' }, imageUrl: 'https://x' })).toEqual([])
    expect(missingTranslations({ links: [{ label: { az: 'A' }, url: 'https://x' }], tagline: { az: 'A', en: 'B' } })).toEqual(['en', 'ru'])
    expect(missingTranslations({ message: 'Plain text works in every language' })).toEqual([])
  })

  it('builds a preview draft that keeps the block identity and order', () => {
    const block = blockOf('HERO')
    const values = blockToForm(block)
    values.hero.headline.en = 'Edited'
    const draft = draftBlock('HERO', values, block)
    expect(draft).toMatchObject({ id: block.id, key: block.key, sortOrder: block.sortOrder })
    expect(draft.payload.headline).toMatchObject({ en: 'Edited' })
    expect(draftBlock('HERO', emptyContentForm(), null)).toMatchObject({ id: DRAFT_ID, sortOrder: Number.MAX_SAFE_INTEGER })
  })

  it('keeps everything about a block when only toggling it', () => {
    const block = blockOf('SHELF')
    expect(blockToInput({ ...block, active: false })).toEqual({
      key: block.key,
      type: 'SHELF',
      payload: block.payload,
      sortOrder: block.sortOrder,
      active: false,
      startsAt: null,
      endsAt: null,
    })
  })
})
