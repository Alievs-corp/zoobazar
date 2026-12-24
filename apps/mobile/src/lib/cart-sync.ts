import { apiRequest } from '../api/client';
import type { ServerCart, ServerCartItem, Uuid } from '../api/types';
import type { CartLine } from '../store/cart-math';
import { runCouponStage } from './coupon-errors';

export type CartSyncStep =
  | { readonly kind: 'remove'; readonly itemId: Uuid }
  | { readonly kind: 'update'; readonly itemId: Uuid; readonly quantity: number }
  | { readonly kind: 'add'; readonly variantId: Uuid; readonly quantity: number };

export function planCartSync(local: readonly CartLine[], server: readonly ServerCartItem[]): readonly CartSyncStep[] {
  const wanted = new Map(local.map((line) => [line.variantId, line.quantity]));
  const matched = new Set<Uuid>();
  const removes: CartSyncStep[] = [];
  const updates: CartSyncStep[] = [];
  for (const item of server) {
    const quantity = wanted.get(item.variantId);
    if (quantity === undefined || matched.has(item.variantId)) {
      removes.push({ kind: 'remove', itemId: item.id });
      continue;
    }
    matched.add(item.variantId);
    if (item.quantity !== quantity) updates.push({ kind: 'update', itemId: item.id, quantity });
  }
  const adds: CartSyncStep[] = local
    .filter((line) => !matched.has(line.variantId))
    .map((line) => ({ kind: 'add', variantId: line.variantId, quantity: line.quantity }));
  return [...removes, ...updates, ...adds];
}

export function cartSignature(lines: readonly CartLine[]): string {
  return lines
    .map((line) => `${line.variantId}:${line.quantity}`)
    .sort()
    .join(',');
}

function sendStep(step: CartSyncStep): Promise<ServerCart> {
  switch (step.kind) {
    case 'remove':
      return apiRequest<ServerCart>(`/cart/items/${encodeURIComponent(step.itemId)}`, { method: 'DELETE' });
    case 'update':
      return apiRequest<ServerCart>(`/cart/items/${encodeURIComponent(step.itemId)}`, {
        method: 'PATCH',
        body: { quantity: step.quantity },
      });
    case 'add':
      return apiRequest<ServerCart>('/cart/items', {
        method: 'POST',
        body: { variantId: step.variantId, quantity: step.quantity },
      });
  }
}

let lastSync: Promise<unknown> = Promise.resolve();

export function syncServerCart(lines: readonly CartLine[]): Promise<ServerCart> {
  const sync = lastSync.then(() => matchServerCart(lines));
  lastSync = sync.catch(() => undefined);
  return sync;
}

function sameCode(a: string | null, b: string | null): boolean {
  return (a ?? '').toLowerCase() === (b ?? '').toLowerCase();
}

export async function syncPricedCart(lines: readonly CartLine[], couponCode: string | null): Promise<ServerCart> {
  const cart = await runCouponStage('sync', () => syncServerCart(lines));
  if (sameCode(cart.couponCode, couponCode)) return cart;
  return runCouponStage('coupon', () =>
    couponCode === null
      ? apiRequest<ServerCart>('/cart/coupon', { method: 'DELETE' })
      : apiRequest<ServerCart>('/cart/coupon', { method: 'POST', body: { code: couponCode } }),
  );
}

async function matchServerCart(lines: readonly CartLine[]): Promise<ServerCart> {
  let cart = await apiRequest<ServerCart>('/cart');
  for (const step of planCartSync(lines, cart.items)) {
    cart = await sendStep(step);
  }
  return cart;
}
