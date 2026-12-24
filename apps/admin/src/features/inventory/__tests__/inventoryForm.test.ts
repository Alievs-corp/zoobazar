import { describe, expect, it } from 'vitest'
import { adjustmentSchema, reasonsFor, stockAfter, thresholdSchema, toAdjustment, type AdjustmentFormValues } from '../inventoryForm'

const FORM: AdjustmentFormValues = { direction: 'remove', quantity: 3, reason: 'DAMAGED', note: ' torn ' }

function messages(values: unknown, stock = 5) {
  const result = adjustmentSchema(stock).safeParse(values)
  return (result.error?.issues ?? []).map((issue) => [issue.path.join('.'), issue.message])
}

describe('stock adjustment form', () => {
  it('sends a removal as a negative change', () => {
    expect(toAdjustment(FORM)).toEqual({ delta: -3, reason: 'DAMAGED', note: 'torn' })
    expect(toAdjustment({ ...FORM, direction: 'add', reason: 'RECEIVED', note: ' ' })).toEqual({
      delta: 3,
      reason: 'RECEIVED',
      note: null,
    })
  })

  it('offers only the reasons that fit the direction', () => {
    expect(reasonsFor('add')).toEqual(['RECEIVED', 'RETURNED', 'CORRECTION', 'OTHER'])
    expect(reasonsFor('remove')).toEqual(['DAMAGED', 'LOST', 'CORRECTION', 'OTHER'])
  })

  it('accepts removing everything but not more', () => {
    expect(messages({ ...FORM, quantity: 5 })).toEqual([])
    expect(messages({ ...FORM, quantity: 6 })).toEqual([['quantity', 'validation.notEnoughStock']])
    expect(messages({ ...FORM, direction: 'add', reason: 'RECEIVED', quantity: 6 })).toEqual([])
  })

  it('needs a whole positive quantity and a reason', () => {
    expect(messages({ ...FORM, quantity: 0 })).toEqual([['quantity', 'validation.min1']])
    expect(messages({ ...FORM, quantity: 1.5 })).toEqual([['quantity', 'validation.integer']])
    expect(messages({ ...FORM, quantity: Number.NaN })).toEqual([['quantity', 'validation.number']])
    expect(messages({ ...FORM, reason: '' })).toEqual([['reason', 'validation.required']])
  })

  it('needs a note for another reason', () => {
    expect(messages({ ...FORM, reason: 'OTHER', note: ' ' })).toEqual([['note', 'validation.required']])
  })

  it('previews the new stock only for a usable quantity', () => {
    expect(stockAfter(5, 'remove', 3)).toBe(2)
    expect(stockAfter(5, 'add', 3)).toBe(8)
    expect(stockAfter(5, 'remove', 6)).toBeNull()
    expect(stockAfter(5, 'add', Number.NaN)).toBeNull()
  })

  it('accepts a zero threshold but not a negative one', () => {
    expect(thresholdSchema.safeParse({ lowStockThreshold: 0 }).success).toBe(true)
    expect(thresholdSchema.safeParse({ lowStockThreshold: -1 }).success).toBe(false)
  })
})
