import type { HomeContent, Shelf } from '../api/types';
import { buildHomeFallback } from '../content/home-fallback';
import type { Translate } from './i18n';
import {
  SHELF_DEFAULT_SIZE,
  SHELF_MAX_SIZE,
  applyHomeContent,
  localized,
  parseAnnouncement,
  parseHomeBlocks,
} from './home-content';

const translate: Translate = (key) => key;
const FALLBACK: HomeContent = buildHomeFallback(translate);

function block(id: string, type: string, payload: unknown, sortOrder = 0) {
  return { id, key: id, type, payload, sortOrder };
}

describe('localized', () => {
  it('takes a plain string as it is', () => {
    expect(localized('  Salam  ', 'en')).toBe('Salam');
  });

  it('picks the shopper language, then az, en, ru', () => {
    const text = { az: 'Pişiklər', en: 'Cats', ru: 'Кошки' };
    expect(localized(text, 'ru')).toBe('Кошки');
    expect(localized({ az: 'Pişiklər', en: '' }, 'en')).toBe('Pişiklər');
    expect(localized({ ru: 'Кошки' }, 'en')).toBe('Кошки');
  });

  it('rejects empty and non-text values', () => {
    expect(localized('', 'az')).toBeNull();
    expect(localized({}, 'az')).toBeNull();
    expect(localized(42, 'az')).toBeNull();
    expect(localized(['Cats'], 'az')).toBeNull();
  });
});

describe('parseHomeBlocks', () => {
  it('reads hero slides in sort order', () => {
    const parsed = parseHomeBlocks(
      [
        block('h2', 'HERO', { headline: 'Second' }, 2),
        block('h1', 'HERO', { eyebrow: 'New', headline: { az: 'Birinci', en: 'First' }, accent: 'now', imageUrl: 'https://cdn.test/a.webp', productSlug: 'salmon' }, 1),
      ],
      'en',
    );
    expect(parsed.heroSlides).toEqual([
      { id: 'h1', eyebrow: 'New', headline: 'First', accent: 'now', imageUrl: 'https://cdn.test/a.webp', targetSlug: 'salmon' },
      { id: 'h2', eyebrow: '', headline: 'Second', accent: '', imageUrl: null, targetSlug: null },
    ]);
  });

  it('skips a broken block and keeps the rest', () => {
    const parsed = parseHomeBlocks(
      [
        block('bad', 'HERO', { eyebrow: 'no headline' }),
        { id: 'no-payload', type: 'HERO' },
        'nonsense',
        block('good', 'HERO', { headline: 'Kept' }),
      ],
      'az',
    );
    expect(parsed.heroSlides?.map((slide) => slide.id)).toEqual(['good']);
  });

  it('turns a shelf into a product query with safe defaults', () => {
    const parsed = parseHomeBlocks(
      [
        block('s1', 'SHELF', { title: 'New Stuff', petType: 'CAT', category: 'dry-food', brand: 'wild-bite', sort: 'popular', size: 6 }),
        block('s2', 'SHELF', { title: 'Everything', petType: 'DRAGON', sort: 'random', size: 500 }),
        block('s3', 'SHELF', { title: 'Defaults', size: 0 }),
      ],
      'az',
    );
    expect(parsed.shelves).toEqual([
      { id: 's1', title: 'New Stuff', query: { petType: 'CAT', category: 'dry-food', brand: 'wild-bite', sort: 'popular', size: 6 } },
      { id: 's2', title: 'Everything', query: { sort: 'newest', size: SHELF_MAX_SIZE } },
      { id: 's3', title: 'Defaults', query: { sort: 'newest', size: SHELF_DEFAULT_SIZE } },
    ]);
  });

  it('uses the first marquee block with text', () => {
    const parsed = parseHomeBlocks(
      [
        block('m0', 'MARQUEE', { dark: [], blue: [] }, 0),
        block('m1', 'MARQUEE', { dark: ['FREE DELIVERY', { az: 'TƏZƏ', en: 'FRESH' }, ''], blue: ['VET APPROVED'] }, 1),
        block('m2', 'MARQUEE', { dark: ['IGNORED'] }, 2),
      ],
      'en',
    );
    expect(parsed.marquee).toEqual({ dark: ['FREE DELIVERY', 'FRESH'], blue: ['VET APPROVED'] });
  });

  it('reads footer links and drops ones without a label or a web address', () => {
    const parsed = parseHomeBlocks(
      [
        block('f', 'FOOTER', {
          tagline: { az: 'Heyvanlar üçün', en: 'For pets' },
          links: [
            { label: { az: 'Haqqımızda', en: 'About' }, url: 'https://zoobazar.az/about' },
            { label: 'No address' },
            { label: 'Script', url: 'javascript:alert(1)' },
          ],
          phone: '+994 12 000 00 00',
        }),
      ],
      'en',
    );
    expect(parsed.footer).toEqual({
      tagline: 'For pets',
      links: [{ id: 'f-0', label: 'About', url: 'https://zoobazar.az/about' }],
      phone: '+994 12 000 00 00',
      email: null,
      copyright: null,
    });
  });

  it('ignores types the home screen does not know', () => {
    const parsed = parseHomeBlocks([block('p', 'PAGE', { body: 'x' }), block('f', 'FOOTER', { links: [] })], 'az');
    expect(parsed).toEqual({ heroSlides: null, shelves: null, marquee: null, footer: null });
  });

  it('returns nothing for a response that is not a list', () => {
    const empty = { heroSlides: null, shelves: null, marquee: null, footer: null };
    expect(parseHomeBlocks(undefined, 'az')).toEqual(empty);
    expect(parseHomeBlocks({ heroSlides: [] }, 'az')).toEqual(empty);
  });
});

describe('parseAnnouncement', () => {
  it('shows the message in the shopper language', () => {
    expect(parseAnnouncement(block('a', 'ANNOUNCEMENT', { message: { az: 'Pulsuz çatdırılma', en: 'Free delivery' } }), 'en')).toEqual({
      message: 'Free delivery',
      visible: true,
    });
  });

  it('hides the bar when the shop owner has no active announcement', () => {
    expect(parseAnnouncement(null, 'az')).toEqual({ message: '', visible: false });
  });

  it('falls back when the announcement is malformed', () => {
    expect(parseAnnouncement(block('a', 'ANNOUNCEMENT', { message: '' }), 'az')).toBeNull();
    expect(parseAnnouncement('oops', 'az')).toBeNull();
  });
});

describe('applyHomeContent', () => {
  it('keeps the whole bundled fallback when the API sent nothing usable', () => {
    expect(applyHomeContent(FALLBACK, { heroSlides: null, shelves: null, marquee: null, footer: null }, null, null)).toEqual(FALLBACK);
  });

  it('replaces only the sections the API provides', () => {
    const shelf: Shelf = { id: 's1', title: 'From the API', products: FALLBACK.shelves[0]?.products ?? [] };
    const content = applyHomeContent(
      FALLBACK,
      {
        heroSlides: [{ id: 'h', eyebrow: '', headline: 'Live', accent: '', imageUrl: null, targetSlug: null }],
        shelves: null,
        marquee: { dark: ['LIVE'], blue: [] },
        footer: { tagline: null, links: [], phone: '+994 12 111 11 11', email: null, copyright: null },
      },
      [shelf],
      { message: 'Live announcement', visible: true },
    );
    expect(content.heroSlides.map((slide) => slide.headline)).toEqual(['Live']);
    expect(content.shelves).toEqual([shelf]);
    expect(content.marquee).toEqual({ dark: ['LIVE'], blue: FALLBACK.marquee.blue });
    expect(content.announcement).toEqual({ message: 'Live announcement', visible: true });
    expect(content.footer).toEqual({ ...FALLBACK.footer, phone: '+994 12 111 11 11' });
    expect(content.mission).toBe(FALLBACK.mission);
  });
});
