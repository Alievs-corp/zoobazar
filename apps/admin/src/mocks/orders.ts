import { paginate, sortBy } from './paginate'
import { addMoney, multiplyMoney, subtractMoney } from '@/utils/money'
import type { Page } from '@/types/api'
import { ORDER_STATUSES, type OrderDetail, type OrderStatus, type OrderSummary, type PaymentStatus } from '@/types/orders'
import type { OrderListQuery } from '@/features/orders/ordersService'

const CUSTOMERS = ['Aysel Mammadova', 'Rauf Aliyev', 'Nigar Huseynova', 'Elvin Hasanov', 'Leyla Ismayilova', 'Tural Guliyev']

function paymentFor(status: OrderStatus): PaymentStatus {
  if (status === 'PENDING_PAYMENT') return 'PENDING'
  if (status === 'CANCELLED') return 'EXPIRED'
  return 'SUCCEEDED'
}

function buildOrders(): OrderSummary[] {
  return Array.from({ length: 27 }, (_, index) => {
    const status = ORDER_STATUSES[index % ORDER_STATUSES.length] ?? 'PAID'
    return {
      id: `00000000-0000-4000-8000-0000000006${String(index).padStart(2, '0')}`,
      number: `ZB-${String(10240 + index)}`,
      customerName: CUSTOMERS[index % CUSTOMERS.length] ?? '',
      status,
      paymentStatus: paymentFor(status),
      total: (25 + index * 4.35).toFixed(2),
      itemCount: 1 + (index % 4),
      createdAt: new Date(Date.UTC(2026, 11, 1, 8 + (index % 12), index * 2)).toISOString(),
    }
  })
}

export function mockRecentOrders(): OrderSummary[] {
  return buildOrders().slice(0, 6)
}

export function mockOrdersPage(query: OrderListQuery): Page<OrderSummary> {
  const term = (query.q ?? '').trim().toLowerCase()
  const filtered = buildOrders().filter((order) => {
    if (query.status && order.status !== query.status) return false
    if (term && !order.number.toLowerCase().includes(term) && !order.customerName.toLowerCase().includes(term)) {
      return false
    }
    return true
  })
  const sorted = sortBy(filtered, query.sort, {
    number: (order) => order.number,
    total: (order) => Number(order.total),
    createdAt: (order) => order.createdAt,
    status: (order) => order.status,
  })
  return paginate(sorted, query)
}

const FLOW: OrderStatus[] = ['PENDING_PAYMENT', 'PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'COMPLETED']

export function mockOrder(id: string): OrderDetail {
  const orders = buildOrders()
  const summary = orders.find((order) => order.id === id) ?? orders[0]
  if (!summary) throw new Error('No mock orders')
  const items = [
    {
      id: `${summary.id}-i1`,
      productName: 'Royal Canin Medium Adult',
      variantName: '15 kg',
      sku: 'RC-MA-15',
      unitPrice: '58.90',
      quantity: 1,
      vendorName: 'ZooBazar Official',
    },
    {
      id: `${summary.id}-i2`,
      productName: 'Cat Litter Clumping',
      variantName: '10 L',
      sku: 'CL-10',
      unitPrice: '14.20',
      quantity: 2,
      vendorName: 'ZooBazar Official',
    },
  ]
  const subtotal = addMoney(...items.map((item) => multiplyMoney(item.unitPrice, item.quantity)))
  const discount = '5.00'
  const deliveryFee = '3.00'
  const reached = FLOW.indexOf(summary.status)
  const steps = reached >= 0 ? FLOW.slice(0, reached + 1) : ['PENDING_PAYMENT' as OrderStatus, summary.status]
  return {
    ...summary,
    total: addMoney(subtractMoney(subtotal, discount), deliveryFee),
    customerPhone: '+994501234567',
    address: { city: 'Baku', district: 'Yasamal', street: 'Hasan Aliyev 12', building: '12', apartment: '34' },
    items,
    subtotal,
    discount,
    deliveryFee,
    couponCode: 'WELCOME5',
    timeline: steps.map((status, index) => ({
      status,
      at: new Date(Date.parse(summary.createdAt) + index * 3600000).toISOString(),
      actor: index === 0 ? null : 'System',
    })),
  }
}
