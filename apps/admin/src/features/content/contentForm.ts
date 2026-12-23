import { z } from 'zod'
import { emptyLocalized } from '@/components/common/formUtils'
import { PET_TYPES, type PetType } from '@/types/catalog'
import {
  SHELF_DEFAULT_SIZE,
  SHELF_MAX_SIZE,
  SHELF_SORTS,
  type ContentBlock,
  type ContentBlockInput,
  type ContentPayload,
  type ContentType,
  type ShelfSort,
} from '@/types/content'
import { isRecordValue, readList, readString, readText, writeText, type LocalizedDraft } from './contentText'

export const MAX_TEXT_LENGTH = 2000
export const MAX_PAGE_LENGTH = 100000
export const MAX_LIST_LENGTH = 50

const WEB_SCHEMES = ['https:', 'http:']
const KEY_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/

export function isWebAddress(value: string): boolean {
  const lower = value.trim().toLowerCase()
  return WEB_SCHEMES.some((scheme) => lower.startsWith(scheme) && lower.length > scheme.length)
}

export interface TextItem {
  text: LocalizedDraft
}

export interface FooterLinkDraft {
  label: LocalizedDraft
  url: string
}

export interface ContentFormValues {
  key: string
  active: boolean
  startsAt: string
  endsAt: string
  hero: { headline: LocalizedDraft; eyebrow: LocalizedDraft; accent: LocalizedDraft; imageUrl: string; productSlug: string }
  shelf: { title: LocalizedDraft; petType: '' | PetType; category: string; brand: string; sort: ShelfSort; size: number }
  marquee: { dark: TextItem[]; blue: TextItem[] }
  announcement: { message: LocalizedDraft }
  footer: { tagline: LocalizedDraft; copyright: LocalizedDraft; phone: string; email: string; links: FooterLinkDraft[] }
  page: { title: LocalizedDraft; body: LocalizedDraft }
}

function limited(max: number) {
  return z.string().max(max, 'validation.tooLong')
}

function textSchema(required: boolean, max = MAX_TEXT_LENGTH): z.ZodType<LocalizedDraft, LocalizedDraft> {
  return z.object({
    az: required ? limited(max).trim().min(1, 'validation.required') : limited(max),
    en: limited(max),
    ru: limited(max),
  })
}

const optionalText = textSchema(false)
const plainString = limited(MAX_TEXT_LENGTH).trim()

function webAddress(required: boolean): z.ZodType<string, string> {
  return plainString.refine((value) => (value === '' ? !required : isWebAddress(value)), 'validation.url')
}

function textList(strict: boolean): z.ZodType<TextItem[], TextItem[]> {
  return z.array(z.object({ text: textSchema(strict) })).max(MAX_LIST_LENGTH, 'validation.tooMany')
}

function keySchema(type: ContentType): z.ZodType<string, string> {
  return z
    .string()
    .trim()
    .max(120, 'validation.tooLong')
    .refine((value) => value !== '' || type !== 'PAGE', 'validation.required')
    .refine((value) => value === '' || KEY_PATTERN.test(value), 'validation.slug')
}

function isBefore(start: string, end: string): boolean {
  const startTime = Date.parse(start)
  const endTime = Date.parse(end)
  return Number.isNaN(startTime) || Number.isNaN(endTime) || startTime < endTime
}

export function contentFormSchema(type: ContentType): z.ZodType<ContentFormValues, ContentFormValues> {
  const is = (candidate: ContentType) => type === candidate
  return z
    .object({
      key: keySchema(type),
      active: z.boolean(),
      startsAt: z.string(),
      endsAt: z.string(),
      hero: z.object({
        headline: textSchema(is('HERO')),
        eyebrow: optionalText,
        accent: optionalText,
        imageUrl: is('HERO') ? webAddress(false) : plainString,
        productSlug: plainString,
      }),
      shelf: z.object({
        title: textSchema(is('SHELF')),
        petType: z.union([z.literal(''), z.enum(PET_TYPES)]),
        category: plainString,
        brand: plainString,
        sort: z.enum(SHELF_SORTS),
        size: is('SHELF')
          ? z
              .number('validation.number')
              .int('validation.integer')
              .min(1, 'validation.shelfSize')
              .max(SHELF_MAX_SIZE, 'validation.shelfSize')
          : z.number(),
      }),
      marquee: z
        .object({ dark: textList(is('MARQUEE')), blue: textList(is('MARQUEE')) })
        .refine((marquee) => !is('MARQUEE') || marquee.dark.length + marquee.blue.length > 0, {
          message: 'validation.marqueeEmpty',
          path: ['dark'],
        }),
      announcement: z.object({ message: textSchema(is('ANNOUNCEMENT')) }),
      footer: z.object({
        tagline: optionalText,
        copyright: optionalText,
        phone: plainString,
        email: plainString,
        links: z
          .array(z.object({ label: textSchema(is('FOOTER')), url: webAddress(is('FOOTER')) }))
          .max(MAX_LIST_LENGTH, 'validation.tooMany'),
      }),
      page: z.object({
        title: textSchema(is('PAGE')),
        body: textSchema(is('PAGE'), MAX_PAGE_LENGTH),
      }),
    })
    .refine((values) => values.startsAt === '' || values.endsAt === '' || isBefore(values.startsAt, values.endsAt), {
      message: 'validation.endsAfterStart',
      path: ['endsAt'],
    })
}

export function emptyContentForm(): ContentFormValues {
  return {
    key: '',
    active: true,
    startsAt: '',
    endsAt: '',
    hero: { headline: emptyLocalized(), eyebrow: emptyLocalized(), accent: emptyLocalized(), imageUrl: '', productSlug: '' },
    shelf: { title: emptyLocalized(), petType: '', category: '', brand: '', sort: 'newest', size: SHELF_DEFAULT_SIZE },
    marquee: { dark: [], blue: [] },
    announcement: { message: emptyLocalized() },
    footer: { tagline: emptyLocalized(), copyright: emptyLocalized(), phone: '', email: '', links: [] },
    page: { title: emptyLocalized(), body: emptyLocalized() },
  }
}

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

export function toLocalInput(iso: string | null): string {
  if (iso === null) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function fromLocalInput(value: string): string | null {
  if (value.trim() === '') return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

function textItems(value: unknown): TextItem[] {
  return readList(value).map((entry) => ({ text: readText(entry) }))
}

function petTypeOf(value: unknown): '' | PetType {
  return PET_TYPES.find((entry) => entry === value) ?? ''
}

function sortOf(value: unknown): ShelfSort {
  return SHELF_SORTS.find((entry) => entry === value) ?? 'newest'
}

function sizeOf(value: unknown): number {
  return typeof value === 'number' && Number.isInteger(value) ? value : SHELF_DEFAULT_SIZE
}

export function blockToForm(block: ContentBlock): ContentFormValues {
  const form = emptyContentForm()
  const payload = block.payload
  form.key = block.key
  form.active = block.active
  form.startsAt = toLocalInput(block.startsAt)
  form.endsAt = toLocalInput(block.endsAt)
  switch (block.type) {
    case 'HERO':
      form.hero = {
        headline: readText(payload.headline),
        eyebrow: readText(payload.eyebrow),
        accent: readText(payload.accent),
        imageUrl: readString(payload.imageUrl),
        productSlug: readString(payload.productSlug),
      }
      break
    case 'SHELF':
      form.shelf = {
        title: readText(payload.title),
        petType: petTypeOf(payload.petType),
        category: readString(payload.category),
        brand: readString(payload.brand),
        sort: sortOf(payload.sort),
        size: sizeOf(payload.size),
      }
      break
    case 'MARQUEE':
      form.marquee = { dark: textItems(payload.dark), blue: textItems(payload.blue) }
      break
    case 'ANNOUNCEMENT':
      form.announcement = { message: readText(payload.message) }
      break
    case 'FOOTER':
      form.footer = {
        tagline: readText(payload.tagline),
        copyright: readText(payload.copyright),
        phone: readString(payload.phone),
        email: readString(payload.email),
        links: readList(payload.links)
          .filter(isRecordValue)
          .map((link) => ({ label: readText(link.label), url: readString(link.url) })),
      }
      break
    case 'PAGE':
      form.page = { title: readText(payload.title), body: readText(payload.body) }
      break
  }
  return form
}

function compact(entries: Record<string, unknown>): ContentPayload {
  const payload: ContentPayload = {}
  for (const [name, value] of Object.entries(entries)) {
    if (value === undefined || value === '') continue
    payload[name] = typeof value === 'string' ? value.trim() : value
  }
  return payload
}

function writeItems(items: TextItem[]): unknown[] {
  return items.map((item) => writeText(item.text)).filter((text) => text !== undefined)
}

export function formToPayload(type: ContentType, values: ContentFormValues): ContentPayload {
  switch (type) {
    case 'HERO':
      return compact({
        headline: writeText(values.hero.headline),
        eyebrow: writeText(values.hero.eyebrow),
        accent: writeText(values.hero.accent),
        imageUrl: values.hero.imageUrl.trim(),
        productSlug: values.hero.productSlug.trim(),
      })
    case 'SHELF':
      return compact({
        title: writeText(values.shelf.title),
        petType: values.shelf.petType,
        category: values.shelf.category.trim(),
        brand: values.shelf.brand.trim(),
        sort: values.shelf.sort,
        size: values.shelf.size,
      })
    case 'MARQUEE':
      return { dark: writeItems(values.marquee.dark), blue: writeItems(values.marquee.blue) }
    case 'ANNOUNCEMENT':
      return compact({ message: writeText(values.announcement.message) })
    case 'FOOTER':
      return compact({
        tagline: writeText(values.footer.tagline),
        copyright: writeText(values.footer.copyright),
        phone: values.footer.phone.trim(),
        email: values.footer.email.trim(),
        links: values.footer.links.map((link) => compact({ label: writeText(link.label), url: link.url.trim() })),
      })
    case 'PAGE':
      return compact({ title: writeText(values.page.title), body: writeText(values.page.body) })
  }
}

export function formToInput(type: ContentType, values: ContentFormValues): ContentBlockInput {
  const key = values.key.trim()
  return {
    ...(key === '' ? {} : { key }),
    type,
    payload: formToPayload(type, values),
    active: values.active,
    startsAt: fromLocalInput(values.startsAt),
    endsAt: fromLocalInput(values.endsAt),
  }
}

export function blockToInput(block: ContentBlock): ContentBlockInput {
  return {
    key: block.key,
    type: block.type,
    payload: block.payload,
    sortOrder: block.sortOrder,
    active: block.active,
    startsAt: block.startsAt,
    endsAt: block.endsAt,
  }
}

export const DRAFT_ID = 'draft'

export function draftBlock(type: ContentType, values: ContentFormValues, base: ContentBlock | null): ContentBlock {
  return {
    id: base?.id ?? DRAFT_ID,
    key: values.key.trim() || (base?.key ?? DRAFT_ID),
    type,
    payload: formToPayload(type, values),
    sortOrder: base?.sortOrder ?? Number.MAX_SAFE_INTEGER,
    active: values.active,
    startsAt: fromLocalInput(values.startsAt),
    endsAt: fromLocalInput(values.endsAt),
  }
}
