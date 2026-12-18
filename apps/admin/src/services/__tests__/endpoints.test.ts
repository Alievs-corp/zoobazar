import { describe, expect, it } from 'vitest'
import { ADMIN, AUTH } from '../endpoints'

const SAMPLE_ID = '00000000-0000-4000-8000-000000000001'

function collect(value: unknown, out: string[]): string[] {
  if (typeof value === 'string') out.push(value)
  else if (typeof value === 'function') out.push((value as (id: string) => string)(SAMPLE_ID))
  else if (typeof value === 'object' && value !== null) Object.values(value).forEach((entry) => collect(entry, out))
  return out
}

describe('endpoint constants', () => {
  it('keeps admin endpoints under /admin and auth under /auth', () => {
    for (const path of collect(ADMIN, [])) expect(path.startsWith('/admin/')).toBe(true)
    for (const path of collect(AUTH, [])) expect(path.startsWith('/auth/')).toBe(true)
  })

  it('exposes the endpoints from the architecture document', () => {
    expect(ADMIN.dashboard.summary).toBe('/admin/dashboard/summary')
    expect(ADMIN.dashboard.sales).toBe('/admin/dashboard/sales')
    expect(ADMIN.dashboard.topProducts).toBe('/admin/dashboard/top-products')
    expect(ADMIN.dashboard.lowStock).toBe('/admin/dashboard/low-stock')
    expect(ADMIN.media).toBe('/admin/media')
    expect(ADMIN.products.import).toBe('/admin/products/import')
    expect(ADMIN.orders.status('abc')).toBe('/admin/orders/abc/status')
    expect(ADMIN.orders.refund('abc')).toBe('/admin/orders/abc/refund')
    expect(ADMIN.subOrders.status('abc')).toBe('/admin/sub-orders/abc/status')
    expect(ADMIN.users.status('abc')).toBe('/admin/users/abc/status')
    expect(ADMIN.vendors.approve('abc')).toBe('/admin/vendors/abc/approve')
    expect(ADMIN.vendors.suspend('abc')).toBe('/admin/vendors/abc/suspend')
    expect(ADMIN.payouts.markPaid('abc')).toBe('/admin/payouts/abc/mark-paid')
    expect(ADMIN.notifications.broadcast).toBe('/admin/notifications/broadcast')
    expect(ADMIN.reviews.status('abc')).toBe('/admin/reviews/abc/status')
    expect(ADMIN.auditLogs).toBe('/admin/audit-logs')
    expect(ADMIN.settings).toBe('/admin/settings')
    expect(AUTH.otpRequest).toBe('/auth/otp/request')
    expect(AUTH.otpVerify).toBe('/auth/otp/verify')
    expect(AUTH.refresh).toBe('/auth/refresh')
    expect(AUTH.logout).toBe('/auth/logout')
  })

  it('has no duplicate paths', () => {
    const paths = collect(ADMIN, [])
    expect(new Set(paths).size).toBe(paths.length)
  })
})
