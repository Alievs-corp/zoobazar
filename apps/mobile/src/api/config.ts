import Constants from 'expo-constants';

interface Extra {
  readonly apiOrigin?: string;
}

function extra(): Extra {
  return (Constants.expoConfig?.extra ?? {}) as Extra;
}

export const API_BASE_PATH = '/api/v1';

export function apiOrigin(): string {
  const origin = extra().apiOrigin;
  if (origin === undefined || origin === '') {
    throw new Error('This build has no apiOrigin. Set ZOOBAZAR_API_ORIGIN and rebuild.');
  }
  return origin;
}

export function apiBaseUrl(): string {
  return apiOrigin() + API_BASE_PATH;
}
