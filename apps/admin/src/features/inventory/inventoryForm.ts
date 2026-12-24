import { z } from 'zod'
import type { ConflictRule } from '@/services/serverErrors'
import { ADJUSTMENT_REASONS, type AdjustmentInput, type AdjustmentReason } from '@/types/inventory'

export const DIRECTIONS = ['add', 'remove'] as const
export type Direction = (typeof DIRECTIONS)[number]

const MAX_QUANTITY = 100000
const MAX_NOTE = 500

const REASONS: Record<Direction, AdjustmentReason[]> = {
  add: ['RECEIVED', 'RETURNED', 'CORRECTION', 'OTHER'],
  remove: ['DAMAGED', 'LOST', 'CORRECTION', 'OTHER'],
}

const wholeNumber = z.number('validation.number').int('validation.integer').max(MAX_QUANTITY, 'validation.tooLarge')

const adjustmentFields = z.object({
  direction: z.enum(DIRECTIONS),
  quantity: wholeNumber.min(1, 'validation.min1'),
  reason: z.enum(['', ...ADJUSTMENT_REASONS]),
  note: z.string().trim().max(MAX_NOTE, 'validation.tooLong'),
})

export const thresholdSchema = z.object({ lowStockThreshold: wholeNumber.min(0, 'validation.min0') })

export type AdjustmentFormValues = z.infer<typeof adjustmentFields>
export type ThresholdFormValues = z.infer<typeof thresholdSchema>

export const STOCK_CONFLICTS: ConflictRule[] = [
  { pattern: /left in stock/i, path: 'quantity', message: 'validation.notEnoughStock' },
]

export function adjustmentSchema(stock: number) {
  return adjustmentFields.superRefine((values, context) => {
    if (values.direction === 'remove' && values.quantity > stock) {
      context.addIssue({ code: 'custom', path: ['quantity'], message: 'validation.notEnoughStock' })
    }
    if (values.reason === '') {
      context.addIssue({ code: 'custom', path: ['reason'], message: 'validation.required' })
    }
    if (values.reason === 'OTHER' && values.note === '') {
      context.addIssue({ code: 'custom', path: ['note'], message: 'validation.required' })
    }
  })
}

export function reasonsFor(direction: Direction): AdjustmentReason[] {
  return REASONS[direction]
}

export function stockAfter(stock: number, direction: Direction, quantity: number): number | null {
  if (!Number.isInteger(quantity) || quantity < 1) return null
  const after = direction === 'add' ? stock + quantity : stock - quantity
  return after < 0 ? null : after
}

export function toAdjustment(values: AdjustmentFormValues): AdjustmentInput {
  if (values.reason === '') throw new Error('An adjustment needs a reason')
  const note = values.note.trim()
  return {
    delta: values.direction === 'add' ? values.quantity : -values.quantity,
    reason: values.reason,
    note: note === '' ? null : note,
  }
}
