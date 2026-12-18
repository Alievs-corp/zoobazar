import { ADMIN } from '@/services/endpoints'
import type { Section } from '@/utils/permissions'

export interface ModuleDefinition {
  key: string
  section: Section
  path: string
  titleKey: string
  endpoint: string
}

export const MODULES: ModuleDefinition[] = [
  { key: 'subOrders', section: 'subOrders', path: '/sub-orders', titleKey: 'nav:items.subOrders', endpoint: ADMIN.subOrders.list },
  { key: 'categories', section: 'categories', path: '/categories', titleKey: 'nav:items.categories', endpoint: ADMIN.categories.list },
  { key: 'brands', section: 'brands', path: '/brands', titleKey: 'nav:items.brands', endpoint: ADMIN.brands.list },
  { key: 'inventory', section: 'inventory', path: '/inventory', titleKey: 'nav:items.inventory', endpoint: ADMIN.inventory },
  { key: 'customers', section: 'customers', path: '/customers', titleKey: 'nav:items.customers', endpoint: ADMIN.users.list },
  { key: 'vendors', section: 'vendors', path: '/vendors', titleKey: 'nav:items.vendors', endpoint: ADMIN.vendors.list },
  { key: 'payments', section: 'payments', path: '/payments', titleKey: 'nav:items.payments', endpoint: ADMIN.payments.list },
  { key: 'payouts', section: 'payouts', path: '/payouts', titleKey: 'nav:items.payouts', endpoint: ADMIN.payouts.list },
  { key: 'refunds', section: 'refunds', path: '/refunds', titleKey: 'nav:items.refunds', endpoint: ADMIN.refunds },
  { key: 'coupons', section: 'coupons', path: '/coupons', titleKey: 'nav:items.coupons', endpoint: ADMIN.coupons.list },
  { key: 'contentHome', section: 'content', path: '/content/home', titleKey: 'nav:items.contentHome', endpoint: ADMIN.content.heroSlides },
  { key: 'contentAnnouncement', section: 'content', path: '/content/announcement', titleKey: 'nav:items.contentAnnouncement', endpoint: ADMIN.content.announcement },
  { key: 'contentPages', section: 'content', path: '/content/pages', titleKey: 'nav:items.contentPages', endpoint: ADMIN.content.pages },
  { key: 'reviews', section: 'reviews', path: '/reviews', titleKey: 'nav:items.reviews', endpoint: ADMIN.reviews.list },
  { key: 'deliveryZones', section: 'deliveryZones', path: '/delivery-zones', titleKey: 'nav:items.deliveryZones', endpoint: ADMIN.deliveryZones.list },
  { key: 'notifications', section: 'notifications', path: '/notifications', titleKey: 'nav:items.notifications', endpoint: ADMIN.notifications.list },
  { key: 'reports', section: 'reports', path: '/reports', titleKey: 'nav:items.reports', endpoint: ADMIN.reports },
  { key: 'staff', section: 'staff', path: '/staff', titleKey: 'nav:items.staff', endpoint: ADMIN.staff.list },
  { key: 'settings', section: 'settings', path: '/settings', titleKey: 'nav:items.settings', endpoint: ADMIN.settings },
  { key: 'auditLog', section: 'auditLog', path: '/audit-log', titleKey: 'nav:items.auditLog', endpoint: ADMIN.auditLogs },
]
