import { describe, expect, it } from 'vitest'
import { ORDER_STATUSES } from '@/types/orders'
import { canTransition, nextStatuses } from '../orderFlow'

describe('order flow', () => {
  it('follows the happy path forward', () => {
    expect(canTransition('PENDING_PAYMENT', 'PAID')).toBe(true)
    expect(canTransition('PAID', 'PROCESSING')).toBe(true)
    expect(canTransition('PROCESSING', 'SHIPPED')).toBe(true)
    expect(canTransition('SHIPPED', 'DELIVERED')).toBe(true)
    expect(canTransition('DELIVERED', 'COMPLETED')).toBe(true)
  })

  it('allows cash on delivery to skip payment', () => {
    expect(canTransition('PENDING_PAYMENT', 'PROCESSING')).toBe(true)
  })

  it('never goes backwards or skips fulfilment', () => {
    expect(canTransition('SHIPPED', 'PAID')).toBe(false)
    expect(canTransition('PAID', 'DELIVERED')).toBe(false)
    expect(canTransition('COMPLETED', 'PROCESSING')).toBe(false)
  })

  it('cannot cancel once shipped', () => {
    expect(canTransition('SHIPPED', 'CANCELLED')).toBe(false)
    expect(canTransition('PROCESSING', 'CANCELLED')).toBe(true)
  })

  it('treats cancelled and refunded as final', () => {
    expect(nextStatuses('CANCELLED')).toEqual([])
    expect(nextStatuses('REFUNDED')).toEqual([])
  })

  it('defines transitions for every status', () => {
    for (const status of ORDER_STATUSES) expect(Array.isArray(nextStatuses(status))).toBe(true)
  })
})
