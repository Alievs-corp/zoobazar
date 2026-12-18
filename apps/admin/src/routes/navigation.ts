import type { Icon } from 'iconsax-react'
import {
  Box,
  Brush2,
  Card,
  Category2,
  Chart2,
  Home2,
  Layer,
  Notification,
  People,
  Profile2User,
  Refresh2,
  Security,
  Setting2,
  Shop,
  ShoppingBag,
  ShoppingCart,
  Star1,
  Tag,
  Ticket,
  Truck,
  Wallet3,
} from 'iconsax-react'
import type { Role, Section } from '@/utils/permissions'

export interface NavChild {
  labelKey: string
  path: string
}

export interface NavItem {
  section: Section
  labelKey: string
  path: string
  icon: Icon
  children?: NavChild[]
}

export interface NavGroup {
  labelKey: string
  items: NavItem[]
}

export const NAV_GROUPS: NavGroup[] = [
  {
    labelKey: 'nav:groups.overview',
    items: [{ section: 'dashboard', labelKey: 'nav:items.dashboard', path: '/', icon: Home2 }],
  },
  {
    labelKey: 'nav:groups.sales',
    items: [
      { section: 'orders', labelKey: 'nav:items.orders', path: '/orders', icon: ShoppingCart },
      { section: 'subOrders', labelKey: 'nav:items.subOrders', path: '/sub-orders', icon: Layer },
      { section: 'payments', labelKey: 'nav:items.payments', path: '/payments', icon: Card },
      { section: 'payouts', labelKey: 'nav:items.payouts', path: '/payouts', icon: Wallet3 },
      { section: 'refunds', labelKey: 'nav:items.refunds', path: '/refunds', icon: Refresh2 },
    ],
  },
  {
    labelKey: 'nav:groups.catalogue',
    items: [
      { section: 'products', labelKey: 'nav:items.products', path: '/products', icon: ShoppingBag },
      { section: 'categories', labelKey: 'nav:items.categories', path: '/categories', icon: Category2 },
      { section: 'brands', labelKey: 'nav:items.brands', path: '/brands', icon: Tag },
      { section: 'inventory', labelKey: 'nav:items.inventory', path: '/inventory', icon: Box },
    ],
  },
  {
    labelKey: 'nav:groups.people',
    items: [
      { section: 'customers', labelKey: 'nav:items.customers', path: '/customers', icon: People },
      { section: 'vendors', labelKey: 'nav:items.vendors', path: '/vendors', icon: Shop },
      { section: 'reviews', labelKey: 'nav:items.reviews', path: '/reviews', icon: Star1 },
    ],
  },
  {
    labelKey: 'nav:groups.marketing',
    items: [
      { section: 'coupons', labelKey: 'nav:items.coupons', path: '/coupons', icon: Ticket },
      {
        section: 'content',
        labelKey: 'nav:items.content',
        path: '/content',
        icon: Brush2,
        children: [
          { labelKey: 'nav:items.contentHome', path: '/content/home' },
          { labelKey: 'nav:items.contentAnnouncement', path: '/content/announcement' },
          { labelKey: 'nav:items.contentPages', path: '/content/pages' },
        ],
      },
      { section: 'notifications', labelKey: 'nav:items.notifications', path: '/notifications', icon: Notification },
    ],
  },
  {
    labelKey: 'nav:groups.operations',
    items: [
      { section: 'deliveryZones', labelKey: 'nav:items.deliveryZones', path: '/delivery-zones', icon: Truck },
      { section: 'reports', labelKey: 'nav:items.reports', path: '/reports', icon: Chart2 },
    ],
  },
  {
    labelKey: 'nav:groups.system',
    items: [
      { section: 'staff', labelKey: 'nav:items.staff', path: '/staff', icon: Profile2User },
      { section: 'settings', labelKey: 'nav:items.settings', path: '/settings', icon: Setting2 },
      { section: 'auditLog', labelKey: 'nav:items.auditLog', path: '/audit-log', icon: Security },
    ],
  },
]

export function homePathFor(role: Role | null | undefined): string {
  return role === 'VENDOR' ? '/orders' : '/'
}
