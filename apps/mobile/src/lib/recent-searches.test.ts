import { RECENT_SEARCH_LIMIT } from '../content/constants';
import { forgetSearches, readRecent, rememberSearch } from './recent-searches';
import type { KeyValueStore } from './storage';

function memoryStore(initial: Record<string, string> = {}): KeyValueStore {
  const entries = new Map(Object.entries(initial));
  return {
    getString: (key) => entries.get(key),
    set: (key, value) => void entries.set(key, value),
    remove: (key) => void entries.delete(key),
    getAllKeys: () => [...entries.keys()],
  };
}

describe('recent searches', () => {
  it('starts empty', () => {
    expect(readRecent(memoryStore())).toEqual([]);
  });

  it('keeps the newest search first', () => {
    const store = memoryStore();
    rememberSearch('salmon', store);
    rememberSearch('beef', store);
    expect(readRecent(store)).toEqual(['beef', 'salmon']);
  });

  it('stores the normalised term and ignores blank input', () => {
    const store = memoryStore();
    rememberSearch('  dry   food ', store);
    rememberSearch('   ', store);
    expect(readRecent(store)).toEqual(['dry food']);
  });

  it('moves a repeated search to the top instead of duplicating it', () => {
    const store = memoryStore();
    rememberSearch('Pişik', store);
    rememberSearch('beef', store);
    rememberSearch('pisik', store);
    expect(readRecent(store)).toEqual(['pisik', 'beef']);
  });

  it('keeps at most the limit', () => {
    const store = memoryStore();
    for (let index = 0; index < RECENT_SEARCH_LIMIT + 3; index += 1) rememberSearch(`term ${index}`, store);
    const recent = readRecent(store);
    expect(recent).toHaveLength(RECENT_SEARCH_LIMIT);
    expect(recent[0]).toBe(`term ${RECENT_SEARCH_LIMIT + 2}`);
  });

  it('survives corrupt storage', () => {
    expect(readRecent(memoryStore({ 'search.recent': '{not json' }))).toEqual([]);
    expect(readRecent(memoryStore({ 'search.recent': '{"a":1}' }))).toEqual([]);
    expect(readRecent(memoryStore({ 'search.recent': '["ok", 3, null]' }))).toEqual(['ok']);
  });

  it('forgets everything', () => {
    const store = memoryStore();
    rememberSearch('salmon', store);
    forgetSearches(store);
    expect(readRecent(store)).toEqual([]);
  });
});
