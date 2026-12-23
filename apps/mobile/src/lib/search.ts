import type { Category } from '../api/types';
import { SEARCH_MIN_LENGTH } from '../content/constants';

const COMBINING_DOT_ABOVE = '\u0307';

const FOLDED_LETTERS: Readonly<Record<string, string>> = {
  ı: 'i',
  ə: 'e',
  ç: 'c',
  ğ: 'g',
  ö: 'o',
  ş: 's',
  ü: 'u',
  ё: 'е',
};

export function normalizeSearchTerm(text: string): string {
  return text.trim().replace(/\s+/g, ' ');
}

export function foldForSearch(text: string): string {
  const lower = normalizeSearchTerm(text).toLowerCase().split(COMBINING_DOT_ABOVE).join('');
  return Array.from(lower, (letter) => FOLDED_LETTERS[letter] ?? letter).join('');
}

export function isSearchable(term: string): boolean {
  return normalizeSearchTerm(term).length >= SEARCH_MIN_LENGTH;
}

export function matchesSearch(text: string, term: string): boolean {
  const needle = foldForSearch(term);
  return needle === '' || foldForSearch(text).includes(needle);
}

export function matchCategories(categories: readonly Category[], term: string): readonly Category[] {
  if (!isSearchable(term)) return [];
  return categories.filter((category) => matchesSearch(category.name, term));
}
