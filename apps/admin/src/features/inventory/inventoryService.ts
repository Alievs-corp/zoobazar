import apiClient from '@/services/apiClient'
import { ADMIN } from '@/services/endpoints'
import { withMockFallback } from '@/services/mockFallback'
import { mockInventoryPage, mockInventorySummary, mockStockHistory } from '@/mocks/inventory'
import type { Page, PageQuery } from '@/types/api'
import type { AdjustmentEntry, AdjustmentInput, InventoryItem, InventorySummary, StockLevel } from '@/types/inventory'

export interface InventoryQuery extends PageQuery {
  level?: StockLevel
}

export const inventoryService = {
  list(query: InventoryQuery): Promise<Page<InventoryItem>> {
    return withMockFallback(
      async () => (await apiClient.get<Page<InventoryItem>>(ADMIN.inventory.list, { params: query })).data,
      () => mockInventoryPage(query),
    )
  },
  summary(): Promise<InventorySummary> {
    return withMockFallback(
      async () => (await apiClient.get<InventorySummary>(ADMIN.inventory.summary)).data,
      mockInventorySummary,
    )
  },
  history(variantId: string, page: number, size: number): Promise<Page<AdjustmentEntry>> {
    return withMockFallback(
      async () =>
        (await apiClient.get<Page<AdjustmentEntry>>(ADMIN.inventory.adjustments(variantId), { params: { page, size } })).data,
      () => mockStockHistory(page, size),
    )
  },
  async adjust(variantId: string, input: AdjustmentInput): Promise<InventoryItem> {
    return (await apiClient.post<InventoryItem>(ADMIN.inventory.adjustments(variantId), input)).data
  },
  async setThreshold(variantId: string, lowStockThreshold: number): Promise<InventoryItem> {
    return (await apiClient.put<InventoryItem>(ADMIN.inventory.threshold(variantId), { lowStockThreshold })).data
  },
}
