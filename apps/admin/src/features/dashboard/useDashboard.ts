import { useApiQuery } from '@/hooks/useApiQuery'
import { ordersService } from '@/features/orders/ordersService'
import { dashboardService } from './dashboardService'
import type { DateRange } from '@/types/dashboard'

export function useDashboardSummary(range: DateRange) {
  return useApiQuery(['dashboard', 'summary', range.from, range.to], () => dashboardService.summary(range))
}

export function useSalesSeries(range: DateRange) {
  return useApiQuery(['dashboard', 'sales', range.from, range.to], () => dashboardService.sales(range))
}

export function useTopProducts(range: DateRange) {
  return useApiQuery(['dashboard', 'top-products', range.from, range.to], () => dashboardService.topProducts(range))
}

export function useLowStock() {
  return useApiQuery(['dashboard', 'low-stock'], () => dashboardService.lowStock())
}

export function useRecentOrders() {
  return useApiQuery(['dashboard', 'recent-orders'], () =>
    ordersService.list({ page: 0, size: 6, sort: 'createdAt,desc' }),
  )
}
