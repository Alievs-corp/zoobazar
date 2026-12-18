import Decimal from 'decimal.js';

export const CURRENCY_SYMBOL = '₼';

export type Money = string;

export function parseMoney(value: Money | null | undefined): Decimal {
  if (value === null || value === undefined || value.trim() === '') return new Decimal(0);
  try {
    return new Decimal(value);
  } catch {
    return new Decimal(0);
  }
}

export function toMoney(value: Decimal): Money {
  return value.toFixed(2, Decimal.ROUND_HALF_UP);
}

export function addMoney(a: Money, b: Money): Money {
  return toMoney(parseMoney(a).plus(parseMoney(b)));
}

export function multiplyMoney(unitPrice: Money, quantity: number): Money {
  return toMoney(parseMoney(unitPrice).times(quantity));
}

export function sumMoney(values: readonly Money[]): Money {
  return toMoney(values.reduce((total, value) => total.plus(parseMoney(value)), new Decimal(0)));
}

export function compareMoney(a: Money, b: Money): number {
  return parseMoney(a).comparedTo(parseMoney(b));
}

export function isPositive(value: Money): boolean {
  return parseMoney(value).greaterThan(0);
}

export function formatMoney(value: Money): string {
  return `${parseMoney(value).toFixed(2, Decimal.ROUND_HALF_UP)} ${CURRENCY_SYMBOL}`;
}

export function discountPercent(price: Money, compareAt: Money | null | undefined): number {
  if (compareAt === null || compareAt === undefined) return 0;
  const reference = parseMoney(compareAt);
  const current = parseMoney(price);
  if (!reference.greaterThan(current) || !reference.greaterThan(0)) return 0;
  return reference.minus(current).dividedBy(reference).times(100).toDecimalPlaces(0, Decimal.ROUND_HALF_UP).toNumber();
}

export function remainingFor(threshold: Money, subtotal: Money): Money {
  const remaining = parseMoney(threshold).minus(parseMoney(subtotal));
  return toMoney(remaining.greaterThan(0) ? remaining : new Decimal(0));
}

export function progressToward(threshold: Money, subtotal: Money): number {
  const limit = parseMoney(threshold);
  if (!limit.greaterThan(0)) return 1;
  const ratio = parseMoney(subtotal).dividedBy(limit);
  if (ratio.greaterThan(1)) return 1;
  if (ratio.lessThan(0)) return 0;
  return ratio.toNumber();
}
