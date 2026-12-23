import { refreshAccessToken } from '../lib/auth';
import { currentAccessToken, hasStoredSession } from '../lib/session';
import { ApiError, sendRequest, type RequestOptions } from './http';

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  let token = currentAccessToken();
  if (token === null && hasStoredSession()) {
    token = await refreshAccessToken();
  }

  try {
    return await sendRequest<T>(path, { ...options, token });
  } catch (failure) {
    if (!(failure instanceof ApiError) || failure.status !== 401 || !hasStoredSession()) throw failure;
    const refreshed = await refreshAccessToken();
    if (refreshed === null) throw failure;
    return sendRequest<T>(path, { ...options, token: refreshed });
  }
}
