import { addMoney, multiplyMoney, sumMoney, type Money } from '../lib/money';
import type { BackdropKey } from '../theme/backdrops';

export interface CartLine {
  readonly variantId: string;
  readonly productId: string;
  readonly slug: string;
  readonly name: string;
  readonly variantName: string;
  readonly unitPrice: Money;
  readonly quantity: number;
  readonly backdrop: BackdropKey;
  readonly imageUrl: string | null;
}

export type NewCartLine = Omit<CartLine, 'quantity'>;

export interface CartTotals {
  readonly count: number;
  readonly subtotal: Money;
}

export function lineTotal(line: CartLine): Money {
  return multiplyMoney(line.unitPrice, line.quantity);
}

export function cartTotals(lines: readonly CartLine[]): CartTotals {
  return {
    count: lines.reduce((total, line) => total + line.quantity, 0),
    subtotal: sumMoney(lines.map(lineTotal)),
  };
}

export function addLine(lines: readonly CartLine[], next: NewCartLine, quantity: number): readonly CartLine[] {
  const amount = Math.max(1, Math.floor(quantity));
  const existing = lines.find((line) => line.variantId === next.variantId);
  if (existing === undefined) return [...lines, { ...next, quantity: amount }];
  return lines.map((line) =>
    line.variantId === next.variantId ? { ...line, quantity: line.quantity + amount } : line,
  );
}

export function setLineQuantity(
  lines: readonly CartLine[],
  variantId: string,
  quantity: number,
): readonly CartLine[] {
  if (quantity <= 0) return lines.filter((line) => line.variantId !== variantId);
  return lines.map((line) => (line.variantId === variantId ? { ...line, quantity: Math.floor(quantity) } : line));
}

export function removeLine(lines: readonly CartLine[], variantId: string): readonly CartLine[] {
  return lines.filter((line) => line.variantId !== variantId);
}

export function totalWith(subtotal: Money, delivery: Money): Money {
  return addMoney(subtotal, delivery);
}
