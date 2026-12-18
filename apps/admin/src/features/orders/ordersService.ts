import apiClient from '@/services/apiClient'
import { ADMIN } from '@/services/endpoints'
import { withMockFallback } from '@/services/mockFallback'
import { mockOrder, mockOrdersPage } from '@/mocks/orders'
import type { Page, PageQuery } from '@/types/api'
import type { OrderDetail, OrderStatus, OrderSummary } from '@/types/orders'

export interface OrderListQuery extends PageQuery {
  status?: OrderStatus | ''
  from?: string
  to?: string
}

export const ordersService = {
  list(query: OrderListQuery): Promise<Page<OrderSummary>> {
    return withMockFallback(
      async () => (await apiClient.get<Page<OrderSummary>>(ADMIN.orders.list, { params: query })).data,
      () => mockOrdersPage(query),
    )
  },
  get(id: string): Promise<OrderDetail> {
    return withMockFallback(
      async () => (await apiClient.get<OrderDetail>(ADMIN.orders.detail(id))).data,
      () => mockOrder(id),
    )
  },
  async updateStatus(id: string, status: OrderStatus): Promise<OrderDetail> {
    return (await apiClient.patch<OrderDetail>(ADMIN.orders.status(id), { status })).data
  },
}
