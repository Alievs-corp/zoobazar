import { ApiError, sendRequest } from '../api/http';
import type { TokenPair } from '../api/types';
import {
  currentAccessToken,
  endSession,
  rememberAccessToken,
  storeRefreshToken,
  storedRefreshToken,
} from './session';

export async function requestOtp(phone: string): Promise<void> {
  await sendRequest<unknown>('/auth/otp/request', { method: 'POST', body: { phone } });
}

export async function verifyOtp(phone: string, code: string): Promise<void> {
  const tokens = await sendRequest<TokenPair>('/auth/otp/verify', {
    method: 'POST',
    body: { phone, code },
  });
  await adopt(tokens);
}

async function adopt(tokens: TokenPair): Promise<void> {
  rememberAccessToken(tokens.accessToken);
  await storeRefreshToken(tokens.refreshToken);
}

let refreshInFlight: Promise<string | null> | null = null;

export function refreshAccessToken(): Promise<string | null> {
  refreshInFlight ??= runRefresh().finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}

async function runRefresh(): Promise<string | null> {
  const refreshToken = await storedRefreshToken();
  if (refreshToken === null) {
    rememberAccessToken(null);
    return null;
  }
  try {
    const tokens = await sendRequest<TokenPair>('/auth/refresh', {
      method: 'POST',
      body: { refreshToken },
    });
    await adopt(tokens);
    return tokens.accessToken;
  } catch (failure) {
    if (failure instanceof ApiError && (failure.status === 401 || failure.status === 403)) {
      await endSession();
      return null;
    }
    rememberAccessToken(null);
    throw failure;
  }
}

export async function signOut(): Promise<void> {
  const refreshToken = await storedRefreshToken();
  const token = currentAccessToken();
  await endSession();
  if (refreshToken === null) return;
  try {
    await sendRequest<unknown>('/auth/logout', { method: 'POST', body: { refreshToken }, token });
  } catch {
    return;
  }
}
