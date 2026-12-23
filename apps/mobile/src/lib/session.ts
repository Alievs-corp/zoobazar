import { useSyncExternalStore } from 'react';
import * as SecureStore from 'expo-secure-store';
import { deviceStore } from './storage';

const REFRESH_TOKEN_KEY = 'zoobazar.refresh-token';
const PRESENT_KEY = 'session.present';

let accessToken: string | null = null;

const listeners = new Set<() => void>();

function announce(): void {
  for (const listener of listeners) listener();
}

export function currentAccessToken(): string | null {
  return accessToken;
}

export function rememberAccessToken(token: string | null): void {
  if (accessToken === token) return;
  accessToken = token;
  announce();
}

export function hasStoredSession(): boolean {
  return deviceStore.getString(PRESENT_KEY) === 'true';
}

export async function storedRefreshToken(): Promise<string | null> {
  if (!hasStoredSession()) return null;
  try {
    const token = await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
    if (token === null) {
      deviceStore.remove(PRESENT_KEY);
      announce();
    }
    return token;
  } catch {
    return null;
  }
}

export async function storeRefreshToken(token: string | null): Promise<void> {
  if (token === null) {
    deviceStore.remove(PRESENT_KEY);
    await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
    announce();
    return;
  }
  await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, token);
  deviceStore.set(PRESENT_KEY, 'true');
  announce();
}

export async function endSession(): Promise<void> {
  accessToken = null;
  await storeRefreshToken(null);
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function useSignedIn(): boolean {
  return useSyncExternalStore(subscribe, hasStoredSession, hasStoredSession);
}
