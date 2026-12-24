import type { PaymentMethod, Uuid } from '../api/types';
import type { CartLine } from '../store/cart-math';
import { cartSignature } from './cart-sync';
import { deviceStore } from './storage';

const KEY = 'checkout.attempt';

export const ATTEMPT_LIFETIME_MS = 30 * 60 * 1000;

export interface CheckoutAttempt {
  readonly key: string;
  readonly cart: string;
  readonly method: PaymentMethod;
  readonly addressId: Uuid;
  readonly startedAt: number;
}

function cartKey(lines: readonly CartLine[], couponCode: string | null): string {
  return `${cartSignature(lines)}|${couponCode ?? ''}`;
}

function newKey(now: number): string {
  const part = () => Math.random().toString(36).slice(2, 12);
  return `m-${now.toString(36)}-${part()}-${part()}`;
}

function isAttempt(value: unknown): value is CheckoutAttempt {
  if (typeof value !== 'object' || value === null) return false;
  const entry = value as Record<string, unknown>;
  return (
    typeof entry.key === 'string' &&
    typeof entry.cart === 'string' &&
    (entry.method === 'CARD' || entry.method === 'CASH_ON_DELIVERY') &&
    typeof entry.addressId === 'string' &&
    typeof entry.startedAt === 'number'
  );
}

function storedAttempt(): CheckoutAttempt | null {
  const raw = deviceStore.getString(KEY);
  if (raw === undefined) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return isAttempt(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function pendingAttempt(
  lines: readonly CartLine[],
  couponCode: string | null,
  now: number = Date.now(),
): CheckoutAttempt | null {
  const attempt = storedAttempt();
  if (attempt === null || attempt.cart !== cartKey(lines, couponCode)) return null;
  return now - attempt.startedAt < ATTEMPT_LIFETIME_MS ? attempt : null;
}

export function startAttempt(
  lines: readonly CartLine[],
  couponCode: string | null,
  method: PaymentMethod,
  addressId: Uuid,
  now: number = Date.now(),
): CheckoutAttempt {
  const attempt: CheckoutAttempt = {
    key: newKey(now),
    cart: cartKey(lines, couponCode),
    method,
    addressId,
    startedAt: now,
  };
  deviceStore.set(KEY, JSON.stringify(attempt));
  return attempt;
}

export function forgetAttempt(): void {
  deviceStore.remove(KEY);
}
