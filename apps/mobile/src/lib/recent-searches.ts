import { RECENT_SEARCH_LIMIT } from '../content/constants';
import { foldForSearch, normalizeSearchTerm } from './search';
import { deviceStore, type KeyValueStore } from './storage';

const KEY = 'search.recent';

export function readRecent(store: KeyValueStore = deviceStore): readonly string[] {
  const raw = store.getString(KEY);
  if (raw === undefined) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((entry): entry is string => typeof entry === 'string').slice(0, RECENT_SEARCH_LIMIT);
  } catch {
    return [];
  }
}

export function rememberSearch(term: string, store: KeyValueStore = deviceStore): readonly string[] {
  const clean = normalizeSearchTerm(term);
  if (clean === '') return readRecent(store);
  const key = foldForSearch(clean);
  const next = [clean, ...readRecent(store).filter((entry) => foldForSearch(entry) !== key)].slice(
    0,
    RECENT_SEARCH_LIMIT,
  );
  store.set(KEY, JSON.stringify(next));
  return next;
}

export function forgetSearches(store: KeyValueStore = deviceStore): void {
  store.remove(KEY);
}
