import type { OrderStatus, ReorderLine } from '../api/types';
import type { CartLine, NewCartLine } from '../store/cart-math';
import { compareMoney, type Money } from './money';
import { MAX_LINE_QUANTITY } from './product';

export interface ReorderAddition {
  readonly line: NewCartLine;
  readonly quantity: number;
}

export interface ReorderPlan {
  readonly additions: readonly ReorderAddition[];
  readonly addedCount: number;
  readonly priceChanges: readonly { readonly name: string; readonly from: Money; readonly to: Money }[];
  readonly limited: readonly { readonly name: string; readonly added: number; readonly wanted: number }[];
  readonly unavailable: readonly string[];
}

const PAST_STATUSES: readonly OrderStatus[] = ['PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'COMPLETED'];

export function isPastOrder(status: OrderStatus): boolean {
  return PAST_STATUSES.includes(status);
}

export function hasNewPrice(line: ReorderLine): boolean {
  return line.price !== null && compareMoney(line.price, line.previousPrice) !== 0;
}

function fullName(line: ReorderLine): string {
  return line.variantName === null || line.variantName === '' ? line.name : `${line.name}, ${line.variantName}`;
}

function cartLineFrom(line: ReorderLine): NewCartLine | null {
  if (line.availability !== 'AVAILABLE') return null;
  if (line.variantId === null || line.productId === null || line.slug === null || line.price === null) return null;
  return {
    variantId: line.variantId,
    productId: line.productId,
    slug: line.slug,
    name: line.name,
    variantName: line.variantName ?? '',
    unitPrice: line.price,
    backdrop: line.backdrop,
    imageUrl: line.imageUrl,
  };
}

export function planReorder(lines: readonly ReorderLine[], cart: readonly CartLine[]): ReorderPlan {
  const held = new Map(cart.map((line) => [line.variantId, line.quantity]));
  const additions: ReorderAddition[] = [];
  const priceChanges: { name: string; from: Money; to: Money }[] = [];
  const limited: { name: string; added: number; wanted: number }[] = [];
  const unavailable: string[] = [];

  for (const line of lines) {
    const name = fullName(line);
    const next = cartLineFrom(line);
    if (next === null) {
      unavailable.push(name);
      continue;
    }
    const inCart = held.get(next.variantId) ?? 0;
    const room = Math.max(0, Math.min(line.stock, MAX_LINE_QUANTITY) - inCart);
    const quantity = Math.min(line.quantity, room);
    if (quantity < line.quantity) limited.push({ name, added: quantity, wanted: line.quantity });
    if (quantity === 0) continue;
    held.set(next.variantId, inCart + quantity);
    additions.push({ line: next, quantity });
    if (hasNewPrice(line)) priceChanges.push({ name, from: line.previousPrice, to: next.unitPrice });
  }

  return {
    additions,
    addedCount: additions.reduce((total, addition) => total + addition.quantity, 0),
    priceChanges,
    limited,
    unavailable,
  };
}
