import { deviceStore, type KeyValueStore } from './storage';

const KEY = 'celebrations.played';
const REMEMBERED = 20;

export type CelebrationMode = 'pending' | 'animated' | 'static';

export function celebrationMode(reducedMotion: boolean | null, firstView: boolean): CelebrationMode {
  if (!firstView) return 'static';
  if (reducedMotion === null) return 'pending';
  return reducedMotion ? 'static' : 'animated';
}

function readPlayed(store: KeyValueStore): readonly string[] {
  const raw = store.getString(KEY);
  if (raw === undefined) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((entry): entry is string => typeof entry === 'string') : [];
  } catch {
    return [];
  }
}

export function hasCelebrated(orderId: string, store: KeyValueStore = deviceStore): boolean {
  return readPlayed(store).includes(orderId);
}

export function markCelebrated(orderId: string, store: KeyValueStore = deviceStore): void {
  const played = readPlayed(store);
  if (played.includes(orderId)) return;
  store.set(KEY, JSON.stringify([orderId, ...played].slice(0, REMEMBERED)));
}
