import type { Money, Uuid } from './api'
import type { OrderSummary } from './orders'

export interface DashboardSummary {
  revenue: Money
  revenueChange: number
  orders: number
  ordersChange: number
  customers: number
  customersChange: number
  averageOrder: Money
  averageOrderChange: number
}

export interface SalesPoint {
  date: string
  revenue: Money
  orders: number
}

export interface TopProduct {
  productId: Uuid
  name: string
  units: number
  revenue: Money
}

export interface LowStockItem {
  variantId: Uuid
  productName: string
  variantName: string
  sku: string
  stock: number
  threshold: number
}

export type RecentOrder = OrderSummary

export interface DateRange {
  from: string
  to: string
}
