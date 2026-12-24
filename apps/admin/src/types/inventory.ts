import type { Uuid } from './api'
import type { ProductStatus } from './catalog'

export const STOCK_LEVELS = ['OK', 'LOW', 'OUT'] as const
export type StockLevel = (typeof STOCK_LEVELS)[number]

export const ADJUSTMENT_REASONS = ['RECEIVED', 'RETURNED', 'DAMAGED', 'LOST', 'CORRECTION', 'OTHER'] as const
export type AdjustmentReason = (typeof ADJUSTMENT_REASONS)[number]

export interface InventoryItem {
  variantId: Uuid
  productId: Uuid
  productName: string
  variantName: string | null
  sku: string
  vendorName: string
  productStatus: ProductStatus
  active: boolean
  stock: number
  lowStockThreshold: number
  level: StockLevel
}

export interface InventorySummary {
  total: number
  low: number
  out: number
}

export interface AdjustmentInput {
  delta: number
  reason: AdjustmentReason
  note: string | null
}

export interface AdjustmentEntry {
  id: Uuid
  delta: number
  stockAfter: number
  reason: AdjustmentReason | 'PRODUCT_EDIT'
  note: string | null
  actorName: string | null
  createdAt: string
}
