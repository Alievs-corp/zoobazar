import type { ContentBlock, ContentPayload, ContentType } from '@/types/content'

function block(index: number, type: ContentType, key: string, sortOrder: number, payload: ContentPayload, extra: Partial<ContentBlock> = {}): ContentBlock {
  return {
    id: `00000000-0000-4000-8000-0000000006${String(index).padStart(2, '0')}`,
    key,
    type,
    payload,
    sortOrder,
    active: true,
    startsAt: null,
    endsAt: null,
    createdAt: '2026-12-01T09:00:00Z',
    updatedAt: '2026-12-01T09:00:00Z',
    ...extra,
  }
}

export function mockContentBlocks(): ContentBlock[] {
  return [
    block(1, 'HERO', 'hero', 0, {
      eyebrow: { az: 'Təbii qida', en: 'Natural food', ru: 'Натуральный корм' },
      headline: { az: 'Yeni gələnlər', en: 'New Stuff in Town', ru: 'Новинки' },
      accent: { az: 'Yeni', en: 'New', ru: 'Новинки' },
    }),
    block(2, 'HERO', 'hero-2', 1, {
      headline: { az: 'Qış endirimi', en: 'Winter sale', ru: 'Зимняя распродажа' },
    }, { startsAt: '2027-01-10T00:00:00Z', endsAt: '2027-01-31T00:00:00Z' }),
    block(3, 'SHELF', 'shelf', 0, {
      title: { az: 'Yeni gələnlər', en: 'New arrivals', ru: 'Новые поступления' },
      sort: 'newest',
      size: 10,
    }),
    block(4, 'SHELF', 'shelf-2', 1, {
      title: { az: 'Pişiklər üçün', en: 'For cats', ru: 'Для кошек' },
      petType: 'CAT',
      sort: 'popular',
      size: 8,
    }),
    block(5, 'SHELF', 'shelf-3', 2, { title: { az: 'Balıqlar', en: 'Fish' }, petType: 'FISH' }, { active: false }),
    block(6, 'MARQUEE', 'marquee', 0, {
      dark: [{ az: 'PULSUZ ÇATDIRILMA', en: 'FREE DELIVERY', ru: 'БЕСПЛАТНАЯ ДОСТАВКА' }],
      blue: [{ az: 'TƏBİİ TƏRKİB', en: 'NATURAL INGREDIENTS', ru: 'НАТУРАЛЬНЫЙ СОСТАВ' }],
    }),
    block(7, 'FOOTER', 'footer', 0, {
      tagline: { az: 'Ev heyvanları üçün hər şey', en: 'Everything for your pets', ru: 'Всё для ваших питомцев' },
      links: [{ label: { az: 'Haqqımızda', en: 'About us', ru: 'О нас' }, url: 'https://zoobazar.az/about' }],
      phone: '+994 12 000 00 00',
      email: 'hello@zoobazar.az',
    }),
    block(8, 'ANNOUNCEMENT', 'announcement', 0, {
      message: { az: '50 AZN-dən yuxarı sifarişlərə pulsuz çatdırılma', en: 'Free delivery on orders over 50 AZN', ru: 'Бесплатная доставка от 50 AZN' },
    }),
    block(9, 'PAGE', 'about', 0, {
      title: { az: 'Haqqımızda', en: 'About us', ru: 'О нас' },
      body: { az: 'ZooBazar ev heyvanları üçün mağazadır.', en: 'ZooBazar is a shop for pets.', ru: 'ZooBazar — магазин для питомцев.' },
    }),
  ]
}
