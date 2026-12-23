import type { Money, Uuid } from './api'

export const ORDER_STATUSES = [
  'PENDING_PAYMENT',
  'PAID',
  'PROCESSING',
  'SHIPPED',
  'DELIVERED',
  'COMPLETED',
  'CANCELLED',
  'REFUND_REQUESTED',
  'REFUNDED',
] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]

export type PaymentStatus = 'CREATED' | 'PENDING' | 'SUCCEEDED' | 'FAILED' | 'EXPIRED'

export type SubOrderStatus = 'NEW' | 'ACCEPTED' | 'PACKED' | 'SHIPPED' | 'DELIVERED' | 'REJECTED'

export interface OrderSummary {
  id: Uuid
  number: string
  customerName: string
  status: OrderStatus
  paymentStatus: PaymentStatus
  total: Money
  itemCount: number
  createdAt: string
}

export interface OrderItem {
  id: Uuid
  productName: string
  variantName: string
  sku: string
  unitPrice: Money
  quantity: number
  vendorName: string
}

export interface OrderStatusEvent {
  status: OrderStatus
  at: string
  actor: string | null
}

export interface OrderAddress {
  city: string
  district: string
  street: string
  building: string
  apartment: string | null
}

export interface OrderDetail extends OrderSummary {
  customerPhone: string
  address: OrderAddress
  items: OrderItem[]
  subtotal: Money
  discount: Money
  deliveryFee: Money
  couponCode: string | null
  timeline: OrderStatusEvent[]
}
