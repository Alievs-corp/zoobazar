import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister';
import { onlineManager, QueryClient } from '@tanstack/react-query';
import type { Persister } from '@tanstack/react-query-persist-client';
import { ApiError } from '../api/http';
import { deviceStore, type KeyValueStore } from './storage';

const CACHE_KEY = 'zoobazar.query-cache.v1';

export const MAX_CACHE_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export const WRITE_THROTTLE_MS = 1_000;

const PERSISTED_ROOTS: readonly string[] = ['content', 'products', 'categories'];

export function shouldPersistQuery(queryKey: readonly unknown[]): boolean {
  const root = queryKey[0];
  return typeof root === 'string' && PERSISTED_ROOTS.includes(root);
}

export function createPersister(
  store: KeyValueStore = deviceStore,
  throttleTime: number = WRITE_THROTTLE_MS,
): Persister {
  return createSyncStoragePersister({
    key: CACHE_KEY,
    throttleTime,
    storage: {
      getItem: (key) => store.getString(key) ?? null,
      setItem: (key, value) => store.set(key, value),
      removeItem: (key) => store.remove(key),
    },
  });
}

export function shouldRetry(failureCount: number, error?: unknown): boolean {
  if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
    if (error.status !== 408 && error.status !== 429) return false;
  }
  return failureCount < 1 && onlineManager.isOnline();
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        networkMode: 'offlineFirst',
        gcTime: MAX_CACHE_AGE_MS,
        staleTime: 60_000,
        retry: shouldRetry,
      },
      mutations: { networkMode: 'offlineFirst' },
    },
  });
}

export function forgetPersistedCache(store: KeyValueStore = deviceStore): void {
  store.remove(CACHE_KEY);
}

export function persistOptions(store?: KeyValueStore, throttleTime?: number) {
  return {
    persister: createPersister(store, throttleTime),
    maxAge: MAX_CACHE_AGE_MS,
    dehydrateOptions: {
      shouldDehydrateQuery: (query: { queryKey: readonly unknown[]; state: { status: string } }) =>
        query.state.status === 'success' && shouldPersistQuery(query.queryKey),
    },
  };
}
