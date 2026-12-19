import { celebrationMode, hasCelebrated, markCelebrated } from './celebrations';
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

describe('celebrationMode', () => {
  it('animates on the first view with motion allowed', () => {
    expect(celebrationMode(false, true)).toBe('animated');
  });

  it('shows the finished checkmark under reduced motion', () => {
    expect(celebrationMode(true, true)).toBe('static');
  });

  it('waits until the reduced motion setting is known', () => {
    expect(celebrationMode(null, true)).toBe('pending');
  });

  it('never replays for an order that was already celebrated', () => {
    expect(celebrationMode(false, false)).toBe('static');
    expect(celebrationMode(null, false)).toBe('static');
  });
});

describe('celebrated orders', () => {
  it('celebrates an order once', () => {
    const store = memoryStore();
    expect(hasCelebrated('order-1', store)).toBe(false);
    markCelebrated('order-1', store);
    markCelebrated('order-1', store);
    expect(hasCelebrated('order-1', store)).toBe(true);
    expect(hasCelebrated('order-2', store)).toBe(false);
    expect(JSON.parse(store.getString('celebrations.played') ?? '[]')).toEqual(['order-1']);
  });

  it('forgets the oldest orders past twenty', () => {
    const store = memoryStore();
    for (let index = 0; index < 21; index += 1) markCelebrated(`order-${index}`, store);
    expect(hasCelebrated('order-0', store)).toBe(false);
    expect(hasCelebrated('order-1', store)).toBe(true);
    expect(hasCelebrated('order-20', store)).toBe(true);
  });

  it('treats corrupt storage as nothing celebrated', () => {
    expect(hasCelebrated('order-1', memoryStore({ 'celebrations.played': 'nope' }))).toBe(false);
    const store = memoryStore({ 'celebrations.played': '{"x":1}' });
    markCelebrated('order-1', store);
    expect(hasCelebrated('order-1', store)).toBe(true);
  });
});
