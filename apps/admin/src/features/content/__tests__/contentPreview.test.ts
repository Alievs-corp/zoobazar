import { describe, expect, it } from 'vitest'
import { mockContentBlocks } from '@/mocks/content'
import type { ContentBlock } from '@/types/content'
import { applyOrder, blockState, blockSummary, buildPreview, moveBlock, orderedOfType, withDraft } from '../contentPreview'

const NOW = Date.parse('2026-12-19T12:00:00Z')

function block(overrides: Partial<ContentBlock>): ContentBlock {
  return {
    id: 'b1',
    key: 'b1',
    type: 'HERO',
    payload: { headline: 'Hi' },
    sortOrder: 0,
    active: true,
    startsAt: null,
    endsAt: null,
    ...overrides,
  }
}

describe('block state', () => {
  it('follows active and the schedule window like the API', () => {
    expect(blockState(block({ active: false }), NOW)).toBe('off')
    expect(blockState(block({ startsAt: '2026-12-20T00:00:00Z' }), NOW)).toBe('scheduled')
    expect(blockState(block({ startsAt: '2026-12-19T12:00:00Z' }), NOW)).toBe('live')
    expect(blockState(block({ endsAt: '2026-12-19T12:00:00Z' }), NOW)).toBe('ended')
    expect(blockState(block({ endsAt: '2026-12-19T12:00:01Z' }), NOW)).toBe('live')
  })
})

describe('home preview', () => {
  it('shows only live blocks, in order, in the chosen language', () => {
    const preview = buildPreview(mockContentBlocks(), 'en', NOW)
    expect(preview.announcement).toBe('Free delivery on orders over 50 AZN')
    expect(preview.heroSlides.map((slide) => slide.headline)).toEqual(['New Stuff in Town'])
    expect(preview.shelves.map((shelf) => shelf.title)).toEqual(['New arrivals', 'For cats'])
    expect(preview.shelves[1]).toMatchObject({ petType: 'CAT', sort: 'popular', size: 8 })
    expect(preview.marquee).toEqual({ dark: ['FREE DELIVERY'], blue: ['NATURAL INGREDIENTS'] })
    expect(preview.footer?.links).toEqual([{ label: 'About us', url: 'https://zoobazar.az/about' }])
  })

  it('shows scheduled slides once their window opens', () => {
    const preview = buildPreview(mockContentBlocks(), 'az', Date.parse('2027-01-15T00:00:00Z'))
    expect(preview.heroSlides.map((slide) => slide.headline)).toEqual(['Yeni gələnlər', 'Qış endirimi'])
  })

  it('skips invalid blocks and keeps the rest, like the app', () => {
    const blocks = [
      block({ id: 'a', sortOrder: 1, payload: { headline: 'Second' } }),
      block({ id: 'b', sortOrder: 0, payload: { eyebrow: 'No headline' } }),
      block({ id: 'c', sortOrder: 0, payload: { headline: 'First', imageUrl: 'javascript:x' } }),
      block({ id: 'd', type: 'SHELF', payload: { title: 'Big', size: 99, sort: 'random' } }),
      block({ id: 'e', type: 'MARQUEE', payload: { dark: [] } }),
      block({ id: 'f', type: 'MARQUEE', sortOrder: 1, payload: { blue: ['B'] } }),
      block({ id: 'g', type: 'FOOTER', payload: { links: [{ label: 'x', url: 'mailto:a@b.c' }] } }),
    ]
    const preview = buildPreview(blocks, 'az', NOW)
    expect(preview.heroSlides).toEqual([
      { id: 'c', eyebrow: null, headline: 'First', accent: null, imageUrl: null },
      { id: 'a', eyebrow: null, headline: 'Second', accent: null, imageUrl: null },
    ])
    expect(preview.shelves[0]).toMatchObject({ size: 20, sort: 'newest' })
    expect(preview.marquee).toEqual({ dark: [], blue: ['B'] })
    expect(preview.footer).toBeNull()
    expect(preview.announcement).toBeNull()
  })

  it('hides the announcement bar when the first live one has no text in any language', () => {
    const blocks = [
      block({ id: 'a', type: 'ANNOUNCEMENT', payload: { message: { az: '' } } }),
      block({ id: 'b', type: 'ANNOUNCEMENT', sortOrder: 1, payload: { message: 'Later' } }),
    ]
    expect(buildPreview(blocks, 'az', NOW).announcement).toBeNull()
  })

  it('puts a draft in place of its block, or adds a new one', () => {
    const blocks = [block({ id: 'a' }), block({ id: 'b' })]
    const edited = block({ id: 'a', payload: { headline: 'Edited' } })
    expect(withDraft(blocks, edited).map((entry) => entry.payload.headline)).toEqual(['Edited', 'Hi'])
    expect(withDraft(blocks, block({ id: 'new' }))).toHaveLength(3)
    expect(withDraft(blocks, null)).toBe(blocks)
  })
})

describe('block list helpers', () => {
  it('summarises a block in the chosen language', () => {
    const [hero, , , , , marquee] = mockContentBlocks()
    expect(hero && blockSummary(hero, 'ru')).toBe('Новинки')
    expect(marquee && blockSummary(marquee, 'en')).toBe('FREE DELIVERY · NATURAL INGREDIENTS')
    expect(blockSummary(block({ payload: {} }), 'az')).toBeNull()
  })

  it('orders blocks of a type and moves one up or down', () => {
    const blocks = [block({ id: 'a', sortOrder: 2 }), block({ id: 'b', sortOrder: 0 }), block({ id: 'c', type: 'SHELF' })]
    const heroes = orderedOfType(blocks, 'HERO')
    expect(heroes.map((entry) => entry.id)).toEqual(['b', 'a'])
    expect(moveBlock(heroes, 'a', -1)).toEqual(['a', 'b'])
    expect(moveBlock(heroes, 'a', 1)).toBeNull()
    expect(moveBlock(heroes, 'b', -1)).toBeNull()
    expect(applyOrder(blocks, ['a', 'b']).map((entry) => [entry.id, entry.sortOrder])).toEqual([
      ['a', 0],
      ['b', 1],
      ['c', 0],
    ])
  })
})
