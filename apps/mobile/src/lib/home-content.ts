import type { FooterLink, HeroSlide, HomeContent, PetType, ProductQuery, ProductSort, Shelf } from '../api/types';
import { LOCALES, type Locale } from './locale';

export const HOME_BLOCK_TYPES = ['HERO', 'SHELF', 'MARQUEE', 'FOOTER'] as const;
export type HomeBlockType = (typeof HOME_BLOCK_TYPES)[number];

export const SHELF_DEFAULT_SIZE = 10;
export const SHELF_MAX_SIZE = 20;

const PET_TYPES: readonly PetType[] = ['CAT', 'DOG', 'BIRD', 'FISH', 'SMALL', 'ACCESSORY'];
const SHELF_SORTS: readonly ProductSort[] = ['newest', 'popular', 'rating', 'price_asc', 'price_desc'];

export interface ShelfSpec {
  readonly id: string;
  readonly title: string;
  readonly query: ProductQuery;
}

export interface MarqueeText {
  readonly dark: readonly string[];
  readonly blue: readonly string[];
}

export interface FooterContent {
  readonly tagline: string | null;
  readonly links: readonly FooterLink[];
  readonly phone: string | null;
  readonly email: string | null;
  readonly copyright: string | null;
}

export interface HomeBlocks {
  readonly heroSlides: readonly HeroSlide[] | null;
  readonly shelves: readonly ShelfSpec[] | null;
  readonly marquee: MarqueeText | null;
  readonly footer: FooterContent | null;
}

export interface Announcement {
  readonly message: string;
  readonly visible: boolean;
}

interface RawBlock {
  readonly id: string;
  readonly type: string;
  readonly sortOrder: number;
  readonly payload: Readonly<Record<string, unknown>>;
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function nonEmpty(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : null;
}

export function localized(value: unknown, locale: Locale): string | null {
  const plain = nonEmpty(value);
  if (plain !== null) return plain;
  if (!isRecord(value)) return null;
  for (const candidate of [locale, ...LOCALES]) {
    const text = nonEmpty(value[candidate]);
    if (text !== null) return text;
  }
  return null;
}

function localizedList(value: unknown, locale: Locale): readonly string[] {
  if (!Array.isArray(value)) return [];
  return value.map((entry) => localized(entry, locale)).filter((entry): entry is string => entry !== null);
}

function rawBlocks(data: unknown): readonly RawBlock[] {
  if (!Array.isArray(data)) return [];
  const blocks: RawBlock[] = [];
  for (const entry of data) {
    if (!isRecord(entry) || !isRecord(entry.payload)) continue;
    const id = nonEmpty(entry.id);
    const type = nonEmpty(entry.type);
    if (id === null || type === null) continue;
    blocks.push({
      id,
      type,
      sortOrder: typeof entry.sortOrder === 'number' ? entry.sortOrder : 0,
      payload: entry.payload,
    });
  }
  return [...blocks].sort((a, b) => a.sortOrder - b.sortOrder);
}

function heroSlide(block: RawBlock, locale: Locale): HeroSlide | null {
  const headline = localized(block.payload.headline, locale);
  if (headline === null) return null;
  return {
    id: block.id,
    eyebrow: localized(block.payload.eyebrow, locale) ?? '',
    headline,
    accent: localized(block.payload.accent, locale) ?? '',
    imageUrl: nonEmpty(block.payload.imageUrl),
    targetSlug: nonEmpty(block.payload.productSlug),
  };
}

function shelfSize(value: unknown): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) return SHELF_DEFAULT_SIZE;
  return Math.min(value, SHELF_MAX_SIZE);
}

function shelfSpec(block: RawBlock, locale: Locale): ShelfSpec | null {
  const title = localized(block.payload.title, locale);
  if (title === null) return null;
  const petType = PET_TYPES.find((entry) => entry === block.payload.petType);
  const category = nonEmpty(block.payload.category);
  const brand = nonEmpty(block.payload.brand);
  return {
    id: block.id,
    title,
    query: {
      ...(petType === undefined ? {} : { petType }),
      ...(category === null ? {} : { category }),
      ...(brand === null ? {} : { brand }),
      sort: SHELF_SORTS.find((entry) => entry === block.payload.sort) ?? 'newest',
      size: shelfSize(block.payload.size),
    },
  };
}

function marqueeText(block: RawBlock, locale: Locale): MarqueeText | null {
  const dark = localizedList(block.payload.dark, locale);
  const blue = localizedList(block.payload.blue, locale);
  return dark.length === 0 && blue.length === 0 ? null : { dark, blue };
}

const WEB_SCHEMES: readonly string[] = ['https:', 'http:'];

function isWebAddress(url: string): boolean {
  return WEB_SCHEMES.some((scheme) => url.toLowerCase().startsWith(scheme));
}

function footerLinks(value: unknown, blockId: string, locale: Locale): readonly FooterLink[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry, index) => {
    if (!isRecord(entry)) return [];
    const label = localized(entry.label, locale);
    const url = nonEmpty(entry.url);
    return label === null || url === null || !isWebAddress(url) ? [] : [{ id: `${blockId}-${index}`, label, url }];
  });
}

function footerContent(block: RawBlock, locale: Locale): FooterContent | null {
  const footer = {
    tagline: localized(block.payload.tagline, locale),
    links: footerLinks(block.payload.links, block.id, locale),
    phone: nonEmpty(block.payload.phone),
    email: nonEmpty(block.payload.email),
    copyright: localized(block.payload.copyright, locale),
  };
  const empty = footer.links.length === 0 && [footer.tagline, footer.phone, footer.email, footer.copyright].every((field) => field === null);
  return empty ? null : footer;
}

function present<T>(values: readonly (T | null)[]): readonly T[] | null {
  const kept = values.filter((value): value is T => value !== null);
  return kept.length === 0 ? null : kept;
}

export function parseHomeBlocks(data: unknown, locale: Locale): HomeBlocks {
  const blocks = rawBlocks(data);
  const ofType = (type: HomeBlockType) => blocks.filter((block) => block.type === type);
  return {
    heroSlides: present(ofType('HERO').map((block) => heroSlide(block, locale))),
    shelves: present(ofType('SHELF').map((block) => shelfSpec(block, locale))),
    marquee: present(ofType('MARQUEE').map((block) => marqueeText(block, locale)))?.[0] ?? null,
    footer: present(ofType('FOOTER').map((block) => footerContent(block, locale)))?.[0] ?? null,
  };
}

export function parseAnnouncement(data: unknown, locale: Locale): Announcement | null {
  if (data === null) return { message: '', visible: false };
  if (!isRecord(data) || !isRecord(data.payload)) return null;
  const message = localized(data.payload.message, locale);
  return message === null ? null : { message, visible: true };
}

export function applyHomeContent(
  fallback: HomeContent,
  blocks: HomeBlocks,
  shelves: readonly Shelf[] | null,
  announcement: Announcement | null,
): HomeContent {
  return {
    ...fallback,
    announcement: announcement ?? fallback.announcement,
    heroSlides: blocks.heroSlides ?? fallback.heroSlides,
    shelves: shelves ?? fallback.shelves,
    marquee: blocks.marquee === null
      ? fallback.marquee
      : {
          dark: blocks.marquee.dark.length > 0 ? blocks.marquee.dark : fallback.marquee.dark,
          blue: blocks.marquee.blue.length > 0 ? blocks.marquee.blue : fallback.marquee.blue,
        },
    footer: blocks.footer === null
      ? fallback.footer
      : {
          tagline: blocks.footer.tagline ?? fallback.footer.tagline,
          links: blocks.footer.links.length > 0 ? blocks.footer.links : fallback.footer.links,
          phone: blocks.footer.phone ?? fallback.footer.phone,
          email: blocks.footer.email ?? fallback.footer.email,
          copyright: blocks.footer.copyright ?? fallback.footer.copyright,
        },
  };
}
