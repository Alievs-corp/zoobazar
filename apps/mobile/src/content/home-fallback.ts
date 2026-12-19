import type { HomeContent } from '../api/types';
import type { Translate } from '../lib/i18n';
import { MOCK_SUMMARIES } from './products';

function id(index: number): string {
  return `d0000000-0000-4000-8000-${String(index).padStart(12, '0')}`;
}

const FOOTER_LINKS: readonly (readonly [string, string])[] = [
  ['footerForCats', 'cats'],
  ['footerForDogs', 'dogs'],
  ['footerPacks', 'packs'],
  ['footerAbout', 'about'],
  ['footerLabs', 'lab-reports'],
  ['footerContact', 'contact'],
  ['footerBlogs', 'blogs'],
  ['footerPrivacy', 'privacy'],
];

export function buildHomeFallback(t: Translate): HomeContent {
  const f = (key: string) => t(`home.fallback.${key}`);
  return {
    announcement: { message: f('announcement'), visible: true },
    heroSlides: [1, 2, 3].map((n) => ({
      id: id(n),
      eyebrow: f(`hero${n}Eyebrow`),
      headline: f(`hero${n}Headline`),
      accent: f(`hero${n}Accent`),
      imageUrl: null,
      targetSlug: MOCK_SUMMARIES[n - 1]?.slug ?? null,
    })),
    shelves: [{ id: id(10), title: t('home.newStuff'), products: MOCK_SUMMARIES.slice(0, 5) }],
    marquee: {
      dark: [f('marquee1'), f('marquee2'), f('marquee3'), f('marquee4')],
      blue: [f('marqueeBlue1'), f('marqueeBlue2'), f('marqueeBlue3')],
    },
    shopFor: [
      { id: id(20), petType: 'CAT', label: t('home.shopFor', { pet: t('home.cats') }), imageUrl: null },
      { id: id(21), petType: 'DOG', label: t('home.shopFor', { pet: t('home.dogs') }), imageUrl: null },
    ],
    mission: {
      script: f('missionScript'),
      headline: f('missionHeadline'),
      accent: f('missionAccent'),
      sub: f('missionSub'),
      imageUrl: null,
    },
    explainer: {
      titleA: f('explainerTitleA'),
      titleB: f('explainerTitleB'),
      bubbles: [
        { id: id(30), title: f('bubble1Title'), stamp: f('bubble1Stamp') },
        { id: id(31), title: f('bubble2Title'), stamp: f('bubble2Stamp') },
      ],
      equation: {
        junk: f('equationJunk'),
        vitamins: f('equationVitamins'),
        still: f('equationStill'),
        result: f('equationResult'),
      },
      script: f('explainerScript'),
      imageUrl: null,
    },
    trust: {
      headline: f('trustHeadline'),
      body: f('trustBody'),
      nutrients: [1, 2, 3, 4].map((n) => ({ id: id(40 + n), label: f(`nutrient${n}`) })),
      imageUrl: null,
    },
    labReport: {
      headline: f('labHeadline'),
      body: f('labBody'),
      ctaLabel: f('labCta'),
      url: 'https://zoobazar.az/lab-reports',
    },
    newsletter: {
      body: f('newsletterBody'),
      socials: [
        { id: id(50), kind: 'instagram', url: 'https://instagram.com' },
        { id: id(51), kind: 'facebook', url: 'https://facebook.com' },
        { id: id(52), kind: 'youtube', url: 'https://youtube.com' },
      ],
    },
    footer: {
      tagline: f('footerTagline'),
      links: FOOTER_LINKS.map(([key, slug], index) => ({
        id: id(60 + index),
        label: f(key),
        url: `https://zoobazar.az/${slug}`,
      })),
      phone: f('footerPhone'),
      email: f('footerEmail'),
      copyright: f('footerCopyright'),
    },
  };
}
