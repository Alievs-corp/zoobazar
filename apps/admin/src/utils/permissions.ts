export const ROLES = ['ADMIN', 'STAFF', 'VENDOR', 'USER'] as const
export type Role = (typeof ROLES)[number]

export const SECTIONS = [
  'dashboard',
  'orders',
  'subOrders',
  'products',
  'categories',
  'brands',
  'inventory',
  'customers',
  'vendors',
  'payments',
  'payouts',
  'refunds',
  'coupons',
  'content',
  'reviews',
  'deliveryZones',
  'notifications',
  'reports',
  'staff',
  'settings',
  'auditLog',
] as const
export type Section = (typeof SECTIONS)[number]

const VENDOR_SECTIONS: readonly Section[] = [
  'orders',
  'subOrders',
  'products',
  'inventory',
  'payouts',
  'reports',
  'coupons',
]

const STAFF_EXCLUDED: readonly Section[] = ['staff', 'settings']

export function can(role: Role | null | undefined, section: Section): boolean {
  if (role === 'ADMIN') return true
  if (role === 'STAFF') return !STAFF_EXCLUDED.includes(section)
  if (role === 'VENDOR') return VENDOR_SECTIONS.includes(section)
  return false
}

export function canAccessPanel(role: Role | null | undefined): boolean {
  return role === 'ADMIN' || role === 'STAFF' || role === 'VENDOR'
}

export function visibleSections(role: Role | null | undefined): Section[] {
  return SECTIONS.filter((section) => can(role, section))
}
