import { apiBaseUrl } from './config';
import { currentLocale } from '../lib/locale';
import type { ApiResponse } from './types';

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export type QueryValue = string | number | boolean | null | undefined;

export interface RequestOptions {
  readonly method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  readonly query?: Readonly<Record<string, QueryValue>>;
  readonly body?: unknown;
  readonly headers?: Readonly<Record<string, string>>;
  readonly token?: string | null;
  readonly signal?: AbortSignal;
}

export function buildUrl(path: string, query?: Readonly<Record<string, QueryValue>>): string {
  const params: string[] = [];
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value === null || value === undefined || value === '') continue;
    params.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
  }
  const suffix = params.length === 0 ? '' : `?${params.join('&')}`;
  return `${apiBaseUrl()}${path}${suffix}`;
}

function isEnvelope(value: unknown): value is ApiResponse<unknown> {
  return typeof value === 'object' && value !== null && 'success' in value && 'data' in value;
}

export function unwrap<T>(status: number, payload: unknown): T {
  if (isEnvelope(payload)) {
    if (!payload.success) throw new ApiError(status, payload.message);
    return payload.data as T;
  }
  throw new ApiError(status, 'Malformed response');
}

export async function sendRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Accept-Language': currentLocale(),
    ...options.headers,
  };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (options.token !== undefined && options.token !== null) headers.Authorization = `Bearer ${options.token}`;

  const response = await fetch(buildUrl(path, options.query), {
    method: options.method ?? 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    signal: options.signal,
  });

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const message = isEnvelope(payload) ? payload.message : response.statusText;
    throw new ApiError(response.status, message);
  }
  return unwrap<T>(response.status, payload);
}
