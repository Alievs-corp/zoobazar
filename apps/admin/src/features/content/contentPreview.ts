import type { Locale } from '@/components/common/formUtils'
import { SHELF_DEFAULT_SIZE, SHELF_MAX_SIZE, SHELF_SORTS, type ContentBlock, type ShelfSort } from '@/types/content'
import { isWebAddress } from './contentForm'
import { isRecordValue, readList, resolveText } from './contentText'

export type BlockState = 'off' | 'scheduled' | 'ended' | 'live'

export function blockState(block: ContentBlock, now: number): BlockState {
  if (!block.active) return 'off'
  if (block.startsAt !== null && Date.parse(block.startsAt) > now) return 'scheduled'
  if (block.endsAt !== null && Date.parse(block.endsAt) <= now) return 'ended'
  return 'live'
}

export interface PreviewSlide {
  id: string
  eyebrow: string | null
  headline: string
  accent: string | null
  imageUrl: string | null
}

export interface PreviewShelf {
  id: string
  title: string
  petType: string | null
  category: string | null
  brand: string | null
  sort: ShelfSort
  size: number
}

export interface PreviewFooter {
  tagline: string | null
  links: { label: string; url: string }[]
  phone: string | null
  email: string | null
  copyright: string | null
}

export interface PreviewHome {
  announcement: string | null
  heroSlides: PreviewSlide[]
  shelves: PreviewShelf[]
  marquee: { dark: string[]; blue: string[] } | null
  footer: PreviewFooter | null
}

function nonEmpty(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : null
}

function texts(value: unknown, locale: Locale): string[] {
  return readList(value)
    .map((entry) => resolveText(entry, locale))
    .filter((entry): entry is string => entry !== null)
}

function slide(block: ContentBlock, locale: Locale): PreviewSlide | null {
  const headline = resolveText(block.payload.headline, locale)
  if (headline === null) return null
  const imageUrl = nonEmpty(block.payload.imageUrl)
  return {
    id: block.id,
    eyebrow: resolveText(block.payload.eyebrow, locale),
    headline,
    accent: resolveText(block.payload.accent, locale),
    imageUrl: imageUrl !== null && isWebAddress(imageUrl) ? imageUrl : null,
  }
}

function shelfSize(value: unknown): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) return SHELF_DEFAULT_SIZE
  return Math.min(value, SHELF_MAX_SIZE)
}

function shelf(block: ContentBlock, locale: Locale): PreviewShelf | null {
  const title = resolveText(block.payload.title, locale)
  if (title === null) return null
  return {
    id: block.id,
    title,
    petType: nonEmpty(block.payload.petType),
    category: nonEmpty(block.payload.category),
    brand: nonEmpty(block.payload.brand),
    sort: SHELF_SORTS.find((entry) => entry === block.payload.sort) ?? 'newest',
    size: shelfSize(block.payload.size),
  }
}

function footer(block: ContentBlock, locale: Locale): PreviewFooter | null {
  const links = readList(block.payload.links)
    .filter(isRecordValue)
    .map((link) => ({ label: resolveText(link.label, locale), url: nonEmpty(link.url) }))
    .filter((link): link is { label: string; url: string } => link.label !== null && link.url !== null && isWebAddress(link.url))
  const result: PreviewFooter = {
    tagline: resolveText(block.payload.tagline, locale),
    links,
    phone: nonEmpty(block.payload.phone),
    email: nonEmpty(block.payload.email),
    copyright: resolveText(block.payload.copyright, locale),
  }
  const empty = result.tagline === null && links.length === 0 && result.phone === null && result.email === null && result.copyright === null
  return empty ? null : result
}

function present<T>(value: T | null): value is T {
  return value !== null
}

export function buildPreview(blocks: ContentBlock[], locale: Locale, now: number): PreviewHome {
  const live = blocks
    .filter((block) => blockState(block, now) === 'live')
    .sort((left, right) => left.sortOrder - right.sortOrder)
  const ofType = (type: ContentBlock['type']) => live.filter((block) => block.type === type)
  const firstAnnouncement = ofType('ANNOUNCEMENT')[0]
  const marquee = ofType('MARQUEE')
    .map((block) => ({ dark: texts(block.payload.dark, locale), blue: texts(block.payload.blue, locale) }))
    .find((strips) => strips.dark.length + strips.blue.length > 0)
  return {
    announcement: firstAnnouncement === undefined ? null : resolveText(firstAnnouncement.payload.message, locale),
    heroSlides: ofType('HERO').map((block) => slide(block, locale)).filter(present),
    shelves: ofType('SHELF').map((block) => shelf(block, locale)).filter(present),
    marquee: marquee ?? null,
    footer: ofType('FOOTER').map((block) => footer(block, locale)).find(present) ?? null,
  }
}

export function withDraft(blocks: ContentBlock[], draft: ContentBlock | null): ContentBlock[] {
  if (draft === null) return blocks
  const replaced = blocks.some((block) => block.id === draft.id)
  return replaced ? blocks.map((block) => (block.id === draft.id ? draft : block)) : [...blocks, draft]
}

const SUMMARY_FIELDS: Record<ContentBlock['type'], string> = {
  HERO: 'headline',
  SHELF: 'title',
  MARQUEE: 'dark',
  ANNOUNCEMENT: 'message',
  FOOTER: 'tagline',
  PAGE: 'title',
}

export function blockSummary(block: ContentBlock, locale: Locale): string | null {
  if (block.type === 'MARQUEE') {
    const strips = [...texts(block.payload.dark, locale), ...texts(block.payload.blue, locale)]
    return strips.length === 0 ? null : strips.join(' · ')
  }
  return resolveText(block.payload[SUMMARY_FIELDS[block.type]], locale)
}

export function orderedOfType(blocks: ContentBlock[], type: ContentBlock['type']): ContentBlock[] {
  return blocks.filter((block) => block.type === type).sort((left, right) => left.sortOrder - right.sortOrder)
}

export function moveBlock(blocks: ContentBlock[], id: string, offset: -1 | 1): string[] | null {
  const ids = blocks.map((block) => block.id)
  const from = ids.indexOf(id)
  const to = from + offset
  if (from < 0 || to < 0 || to >= ids.length) return null
  const moved = [...ids]
  const [entry] = moved.splice(from, 1)
  if (entry === undefined) return null
  moved.splice(to, 0, entry)
  return moved
}

export function applyOrder(blocks: ContentBlock[], ids: string[]): ContentBlock[] {
  const position = new Map(ids.map((id, index) => [id, index]))
  return blocks.map((block) => {
    const index = position.get(block.id)
    return index === undefined ? block : { ...block, sortOrder: index }
  })
}
