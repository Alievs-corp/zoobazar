import apiClient from '@/services/apiClient'
import { ADMIN } from '@/services/endpoints'
import { withMockFallback } from '@/services/mockFallback'
import { mockLowStock, mockSales, mockSummary, mockTopProducts } from '@/mocks/dashboard'
import type { DashboardSummary, DateRange, LowStockItem, SalesPoint, TopProduct } from '@/types/dashboard'

export const dashboardService = {
  summary(range: DateRange): Promise<DashboardSummary> {
    return withMockFallback(
      async () => (await apiClient.get<DashboardSummary>(ADMIN.dashboard.summary, { params: range })).data,
      mockSummary,
    )
  },
  sales(range: DateRange): Promise<SalesPoint[]> {
    return withMockFallback(
      async () => (await apiClient.get<SalesPoint[]>(ADMIN.dashboard.sales, { params: range })).data,
      () => mockSales(range),
    )
  },
  topProducts(range: DateRange): Promise<TopProduct[]> {
    return withMockFallback(
      async () => (await apiClient.get<TopProduct[]>(ADMIN.dashboard.topProducts, { params: range })).data,
      mockTopProducts,
    )
  },
  lowStock(): Promise<LowStockItem[]> {
    return withMockFallback(
      async () => (await apiClient.get<LowStockItem[]>(ADMIN.dashboard.lowStock)).data,
      mockLowStock,
    )
  },
}
