import { paginate, sortBy } from './paginate'
import { mockProductsPage } from './products'
import type { Page } from '@/types/api'
import type { AdjustmentEntry, InventoryItem, InventorySummary, StockLevel } from '@/types/inventory'
import type { InventoryQuery } from '@/features/inventory/inventoryService'

const THRESHOLD = 5
const STOCKS = [24, 3, 0, 12, 5, 40]

function levelOf(stock: number): StockLevel {
  if (stock === 0) return 'OUT'
  return stock <= THRESHOLD ? 'LOW' : 'OK'
}

function mockItems(): InventoryItem[] {
  return mockProductsPage({ page: 0, size: 100 })
    .content.filter((product) => product.status !== 'ARCHIVED')
    .flatMap((product) => product.variants.map((variant) => ({ product, variant })))
    .map(({ product, variant }, index) => {
      const stock = STOCKS[index % STOCKS.length] ?? 0
      return {
        variantId: variant.id ?? variant.sku,
        productId: product.id,
        productName: product.name.az,
        variantName: variant.name.az,
        sku: variant.sku,
        vendorName: product.vendorName,
        productStatus: product.status,
        active: true,
        stock,
        lowStockThreshold: THRESHOLD,
        level: levelOf(stock),
      }
    })
}

export function mockInventoryPage(query: InventoryQuery): Page<InventoryItem> {
  const term = (query.q ?? '').toLowerCase()
  const items = mockItems().filter(
    (item) =>
      (!query.level || item.level === query.level) &&
      `${item.productName} ${item.sku}`.toLowerCase().includes(term),
  )
  return paginate(
    sortBy(items, query.sort, {
      product: (item) => item.productName,
      sku: (item) => item.sku,
      stock: (item) => item.stock,
      threshold: (item) => item.lowStockThreshold,
    }),
    query,
  )
}

export function mockInventorySummary(): InventorySummary {
  const items = mockItems()
  const count = (level: StockLevel) => items.filter((item) => item.level === level).length
  return { total: items.length, low: count('LOW'), out: count('OUT') }
}

export function mockStockHistory(page: number, size: number): Page<AdjustmentEntry> {
  const entries: AdjustmentEntry[] = [
    { id: '2', delta: -2, stockAfter: 24, reason: 'DAMAGED', note: null, actorName: 'Admin', createdAt: '2026-12-22T09:30:00Z' },
    { id: '1', delta: 26, stockAfter: 26, reason: 'RECEIVED', note: null, actorName: 'Admin', createdAt: '2026-12-20T14:00:00Z' },
  ]
  return paginate(entries, { page, size })
}
