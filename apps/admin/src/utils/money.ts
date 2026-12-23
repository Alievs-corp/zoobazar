import Decimal from 'decimal.js'

export const CURRENCY = 'AZN'

export type Money = string

function toDecimal(value: Decimal.Value | null | undefined): Decimal {
  if (value === null || value === undefined || value === '') return new Decimal(0)
  try {
    return new Decimal(value)
  } catch {
    return new Decimal(0)
  }
}

export function isMoney(value: string): boolean {
  return /^-?\d+(\.\d{1,2})?$/.test(value.trim())
}

export function normalizeMoney(value: Decimal.Value | null | undefined): Money {
  return toDecimal(value).toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toFixed(2)
}

export function addMoney(...values: Array<Money | null | undefined>): Money {
  return normalizeMoney(values.reduce<Decimal>((sum, value) => sum.plus(toDecimal(value)), new Decimal(0)))
}

export function subtractMoney(left: Money, right: Money): Money {
  return normalizeMoney(toDecimal(left).minus(toDecimal(right)))
}

export function multiplyMoney(value: Money, quantity: number): Money {
  return normalizeMoney(toDecimal(value).times(quantity))
}

export function compareMoney(left: Money, right: Money): number {
  return toDecimal(left).comparedTo(toDecimal(right))
}

export function formatMoney(value: Money | null | undefined, currency: string = CURRENCY): string {
  const amount = normalizeMoney(value)
  const [whole = '0', fraction = '00'] = amount.split('.')
  const negative = whole.startsWith('-')
  const digits = negative ? whole.slice(1) : whole
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
  return `${negative ? '-' : ''}${grouped}.${fraction} ${currency}`
}
