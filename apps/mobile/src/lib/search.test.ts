import type { Category } from '../api/types';
import { filterMockProducts } from '../content/products';
import { foldForSearch, isSearchable, matchCategories, matchesSearch, normalizeSearchTerm } from './search';

function category(name: string, index: number): Category {
  return {
    id: `cccccccc-0000-4000-8000-00000000000${index}`,
    slug: name.toLowerCase(),
    name,
    imageUrl: null,
    petType: null,
    sortOrder: index,
  };
}

const CATEGORIES: readonly Category[] = [category('Pişiklər', 1), category('İtlər', 2), category('Quşlar', 3)];

describe('normalizeSearchTerm', () => {
  it('trims and collapses inner whitespace', () => {
    expect(normalizeSearchTerm('  dry   cat\tfood ')).toBe('dry cat food');
  });
});

describe('foldForSearch', () => {
  it('folds Azerbaijani letters to their Latin keyboard spelling', () => {
    expect(foldForSearch('Pişik Yemi')).toBe('pisik yemi');
    expect(foldForSearch('Ərzaq')).toBe('erzaq');
    expect(foldForSearch('ÇÖĞÜŞ')).toBe('cogus');
  });

  it('treats dotted and dotless i as the same letter', () => {
    expect(foldForSearch('İt')).toBe('it');
    expect(foldForSearch('qılınc')).toBe('qilinc');
    expect(foldForSearch('İt')).toBe(foldForSearch('it'));
  });

  it('treats Russian ё as е', () => {
    expect(foldForSearch('Ёж')).toBe('еж');
  });
});

describe('isSearchable', () => {
  it('needs at least two characters after trimming', () => {
    expect(isSearchable(' a ')).toBe(false);
    expect(isSearchable('ab')).toBe(true);
  });
});

describe('matchesSearch', () => {
  it('matches across case and Azerbaijani letters', () => {
    expect(matchesSearch('Pişik yemi', 'PISIK')).toBe(true);
    expect(matchesSearch('İtlər üçün', 'itler')).toBe(true);
    expect(matchesSearch('Quşlar', 'balıq')).toBe(false);
  });

  it('matches everything for an empty term', () => {
    expect(matchesSearch('anything', '   ')).toBe(true);
  });
});

describe('matchCategories', () => {
  it('returns nothing below the minimum length', () => {
    expect(matchCategories(CATEGORIES, 'i')).toEqual([]);
  });

  it('finds categories typed without Azerbaijani letters', () => {
    expect(matchCategories(CATEGORIES, 'pisik').map((entry) => entry.name)).toEqual(['Pişiklər']);
    expect(matchCategories(CATEGORIES, 'itl').map((entry) => entry.name)).toEqual(['İtlər']);
  });

  it('keeps the category order', () => {
    expect(matchCategories(CATEGORIES, 'lar').map((entry) => entry.name)).toEqual(['Quşlar']);
  });
});

describe('filterMockProducts search', () => {
  it('uses the same matching as the screen', () => {
    const all = filterMockProducts({}).content;
    const first = all[0];
    if (first === undefined) throw new Error('mock catalogue is empty');
    const term = first.name.slice(0, 3).toUpperCase();
    const found = filterMockProducts({ q: `  ${term}  ` }).content;
    expect(found.map((product) => product.id)).toContain(first.id);
    expect(found.every((product) => matchesSearch(product.name, term))).toBe(true);
  });
});
