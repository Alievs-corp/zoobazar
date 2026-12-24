export const API_PREFIX = '/api/v1'

export const AUTH = {
  otpRequest: '/auth/otp/request',
  otpVerify: '/auth/otp/verify',
  login: '/auth/login',
  refresh: '/auth/refresh',
  logout: '/auth/logout',
} as const

export const ADMIN = {
  dashboard: {
    summary: '/admin/dashboard/summary',
    sales: '/admin/dashboard/sales',
    topProducts: '/admin/dashboard/top-products',
    lowStock: '/admin/dashboard/low-stock',
  },
  products: {
    list: '/admin/products',
    detail: (id: string) => `/admin/products/${id}`,
    variants: (id: string) => `/admin/products/${id}/variants`,
    variant: (id: string, variantId: string) => `/admin/products/${id}/variants/${variantId}`,
    import: '/admin/products/import',
  },
  categories: {
    list: '/admin/categories',
    detail: (id: string) => `/admin/categories/${id}`,
    order: '/admin/categories/order',
  },
  brands: {
    list: '/admin/brands',
    detail: (id: string) => `/admin/brands/${id}`,
    order: '/admin/brands/order',
  },
  media: '/admin/media',
  orders: {
    list: '/admin/orders',
    detail: (id: string) => `/admin/orders/${id}`,
    status: (id: string) => `/admin/orders/${id}/status`,
    refund: (id: string) => `/admin/orders/${id}/refund`,
  },
  subOrders: {
    list: '/admin/sub-orders',
    status: (id: string) => `/admin/sub-orders/${id}/status`,
  },
  users: {
    list: '/admin/users',
    detail: (id: string) => `/admin/users/${id}`,
    status: (id: string) => `/admin/users/${id}/status`,
  },
  vendors: {
    list: '/admin/vendors',
    detail: (id: string) => `/admin/vendors/${id}`,
    approve: (id: string) => `/admin/vendors/${id}/approve`,
    suspend: (id: string) => `/admin/vendors/${id}/suspend`,
  },
  payments: {
    list: '/admin/payments',
  },
  payouts: {
    list: '/admin/payouts',
    markPaid: (id: string) => `/admin/payouts/${id}/mark-paid`,
  },
  reports: '/admin/reports',
  coupons: {
    list: '/admin/coupons',
    detail: (id: string) => `/admin/coupons/${id}`,
  },
  content: {
    blocks: '/admin/content/blocks',
    block: (id: string) => `/admin/content/blocks/${id}`,
    order: '/admin/content/blocks/order',
  },
  notifications: {
    list: '/admin/notifications',
    broadcast: '/admin/notifications/broadcast',
  },
  deliveryZones: {
    list: '/admin/delivery-zones',
    detail: (id: string) => `/admin/delivery-zones/${id}`,
  },
  reviews: {
    list: '/admin/reviews',
    status: (id: string) => `/admin/reviews/${id}/status`,
  },
  staff: {
    list: '/admin/staff',
    detail: (id: string) => `/admin/staff/${id}`,
  },
  settings: '/admin/settings',
  auditLogs: '/admin/audit-logs',
  inventory: {
    list: '/admin/inventory',
    summary: '/admin/inventory/summary',
    adjustments: (id: string) => `/admin/inventory/${id}/adjustments`,
    threshold: (id: string) => `/admin/inventory/${id}/threshold`,
  },
  refunds: '/admin/refunds',
} as const
