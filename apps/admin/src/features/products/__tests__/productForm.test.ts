import { describe, expect, it } from 'vitest'
import { mockProduct } from '@/mocks/products'
import { emptyProductForm, formToInput, productFormSchema, productToForm } from '../productForm'

function validForm() {
  const form = emptyProductForm()
  form.categoryId = '00000000-0000-4000-8000-000000000301'
  form.name = { az: 'Qamçı', en: 'Leash', ru: 'Поводок' }
  form.slug = 'leash'
  form.variants = [
    {
      id: null,
      sku: 'LS-1',
      name: { az: 'S', en: 'S', ru: 'S' },
      price: '12.5',
      compareAtPrice: '',
      stock: 3,
      weight: '',
      barcode: '',
    },
  ]
  return form
}

function messagesOf(values: unknown): string[] {
  const result = productFormSchema.safeParse(values)
  return result.success ? [] : result.error.issues.map((issue) => issue.message)
}

describe('product form', () => {
  it('rejects an empty form with translation keys', () => {
    expect(messagesOf(emptyProductForm())).toContain('validation.required')
  })

  it('accepts a valid form', () => {
    expect(productFormSchema.safeParse(validForm()).success).toBe(true)
  })

  it('rejects bad money, slug and negative stock', () => {
    const form = validForm()
    form.slug = 'Not A Slug'
    const variant = form.variants[0]
    if (!variant) throw new Error('missing variant')
    variant.price = '12.555'
    variant.stock = -1
    const messages = messagesOf(form)
    expect(messages).toContain('validation.slug')
    expect(messages).toContain('validation.money')
    expect(messages).toContain('validation.min0')
  })

  it('requires at least one variant', () => {
    const form = validForm()
    form.variants = []
    expect(messagesOf(form)).toContain('validation.variantRequired')
  })

  it('normalizes money and empties when building the API input', () => {
    const input = formToInput(validForm())
    expect(input.brandId).toBeNull()
    const variant = input.variants[0]
    expect(variant?.price).toBe('12.50')
    expect(variant?.compareAtPrice).toBeNull()
    expect(variant?.weight).toBeNull()
  })

  it('round-trips a product through the form', () => {
    const product = mockProduct('00000000-0000-4000-8000-000000000503')
    const input = formToInput(productToForm(product))
    expect(input.slug).toBe(product.slug)
    expect(input.variants).toHaveLength(product.variants.length)
    expect(input.name).toEqual(product.name)
  })
})
