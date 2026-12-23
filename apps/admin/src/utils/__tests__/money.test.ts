import { describe, expect, it } from 'vitest'
import {
  addMoney,
  compareMoney,
  formatMoney,
  isMoney,
  multiplyMoney,
  normalizeMoney,
  subtractMoney,
} from '../money'

describe('money', () => {
  it('adds without floating point drift', () => {
    expect(addMoney('0.10', '0.20')).toBe('0.30')
    expect(addMoney('19.99', '0.01', null, undefined)).toBe('20.00')
  })

  it('subtracts and multiplies exactly', () => {
    expect(subtractMoney('10.00', '0.30')).toBe('9.70')
    expect(multiplyMoney('14.20', 3)).toBe('42.60')
    expect(multiplyMoney('0.07', 100)).toBe('7.00')
  })

  it('normalizes to two decimals with half-up rounding', () => {
    expect(normalizeMoney('12.5')).toBe('12.50')
    expect(normalizeMoney('1.005')).toBe('1.01')
    expect(normalizeMoney('')).toBe('0.00')
    expect(normalizeMoney('not a number')).toBe('0.00')
  })

  it('compares amounts', () => {
    expect(compareMoney('10.00', '9.99')).toBe(1)
    expect(compareMoney('9.99', '10.00')).toBe(-1)
    expect(compareMoney('10.0', '10.00')).toBe(0)
  })

  it('validates money text', () => {
    expect(isMoney('12.50')).toBe(true)
    expect(isMoney('12')).toBe(true)
    expect(isMoney('12.505')).toBe(false)
    expect(isMoney('abc')).toBe(false)
    expect(isMoney('')).toBe(false)
  })

  it('formats with grouping and currency', () => {
    expect(formatMoney('48215.4')).toBe('48 215.40 AZN')
    expect(formatMoney('-5')).toBe('-5.00 AZN')
    expect(formatMoney(null)).toBe('0.00 AZN')
  })
})
