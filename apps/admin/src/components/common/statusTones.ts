export type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'brand'

export const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-surface-alt text-graphite',
  success: 'bg-success/10 text-success',
  warning: 'bg-warning/15 text-orange-700',
  danger: 'bg-danger/10 text-danger',
  info: 'bg-info/10 text-sky-600',
  brand: 'bg-orange-500/10 text-orange-700',
}

const STATUS_TONES: Record<string, BadgeTone> = {
  DRAFT: 'neutral',
  ACTIVE: 'success',
  ARCHIVED: 'neutral',
  PENDING_PAYMENT: 'warning',
  PAID: 'info',
  PROCESSING: 'brand',
  SHIPPED: 'info',
  DELIVERED: 'success',
  COMPLETED: 'success',
  CANCELLED: 'danger',
  REFUND_REQUESTED: 'warning',
  REFUNDED: 'neutral',
  CREATED: 'neutral',
  PENDING: 'warning',
  SUCCEEDED: 'success',
  FAILED: 'danger',
  EXPIRED: 'neutral',
  NEW: 'info',
  ACCEPTED: 'brand',
  PACKED: 'brand',
  REJECTED: 'danger',
}

export function toneForStatus(status: string): BadgeTone {
  return STATUS_TONES[status] ?? 'neutral'
}

