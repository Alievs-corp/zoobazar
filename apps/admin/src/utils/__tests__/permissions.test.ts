import { describe, expect, it } from 'vitest'
import { SECTIONS, can, canAccessPanel, visibleSections, type Section } from '../permissions'

const VENDOR_ALLOWED: Section[] = ['orders', 'subOrders', 'products', 'inventory', 'payouts', 'reports', 'coupons']

describe('can', () => {
  it('lets ADMIN see every section', () => {
    for (const section of SECTIONS) expect(can('ADMIN', section)).toBe(true)
  })

  it('limits VENDOR to the vendor sections', () => {
    for (const section of SECTIONS) {
      expect(can('VENDOR', section)).toBe(VENDOR_ALLOWED.includes(section))
    }
  })

  it('keeps staff and settings away from STAFF', () => {
    expect(can('STAFF', 'staff')).toBe(false)
    expect(can('STAFF', 'settings')).toBe(false)
    expect(can('STAFF', 'orders')).toBe(true)
    expect(can('STAFF', 'dashboard')).toBe(true)
  })

  it('denies shoppers and anonymous users everything', () => {
    for (const section of SECTIONS) {
      expect(can('USER', section)).toBe(false)
      expect(can(null, section)).toBe(false)
      expect(can(undefined, section)).toBe(false)
    }
  })
})

describe('canAccessPanel', () => {
  it('allows only panel roles', () => {
    expect(canAccessPanel('ADMIN')).toBe(true)
    expect(canAccessPanel('STAFF')).toBe(true)
    expect(canAccessPanel('VENDOR')).toBe(true)
    expect(canAccessPanel('USER')).toBe(false)
    expect(canAccessPanel(null)).toBe(false)
  })
})

describe('visibleSections', () => {
  it('matches can for the vendor role', () => {
    expect(visibleSections('VENDOR')).toEqual(SECTIONS.filter((section) => VENDOR_ALLOWED.includes(section)))
  })
})
