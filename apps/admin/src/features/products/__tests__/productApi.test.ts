import { describe, expect, it } from 'vitest'
import { mockProduct } from '@/mocks/products'
import { fromApiProduct, toApiProduct, toLocalizedText, type ApiProductDetail } from '../productApi'
import { emptyProductForm, formToInput, planVariantSync, productErrorPath } from '../productForm'
import { importCodeKey, importTemplate, IMPORT_COLUMNS } from '../productImport'

const detail: ApiProductDetail = {
  id: 'p1',
  slug: 'kibble',
  name: 'Yem',
  nameTranslations: { az: 'Yem', en: 'Kibble' },
  description: 'Old text',
  descriptionTranslations: {},
  status: 'ACTIVE',
  petType: null,
  images: ['https://cdn.test/a.webp'],
  brand: null,
  category: { id: 'c1', name: 'Dog food', slug: 'dog-food' },
  vendor: { id: 'v1', name: 'Pet Planet', slug: 'pet-planet' },
  rating: 4.5,
  variants: [
    {
      id: 'x1',
      sku: 'K-1',
      name: '2 kg',
      price: '12.50',
      compareAtPrice: null,
      stock: 3,
      weight: 2,
      barcode: null,
      active: true,
    },
  ],
}

describe('product API mapping', () => {
  it('reads translations and falls back to the single text for older rows', () => {
    expect(toLocalizedText({ az: 'Yem', en: 'Kibble' }, 'Yem')).toEqual({ az: 'Yem', en: 'Kibble', ru: '' })
    expect(toLocalizedText({}, 'Old text')).toEqual({ az: 'Old text', en: '', ru: '' })
    expect(toLocalizedText(null, null)).toEqual({ az: '', en: '', ru: '' })
  })

  it('turns the API detail into the admin product', () => {
    const product = fromApiProduct(detail)
    expect(product).toMatchObject({
      vendorId: 'v1',
      vendorName: 'Pet Planet',
      categoryId: 'c1',
      brandId: null,
      name: { az: 'Yem', en: 'Kibble', ru: '' },
      description: { az: 'Old text', en: '', ru: '' },
      petType: 'DOG',
      images: [{ id: 'https://cdn.test/a.webp', url: 'https://cdn.test/a.webp' }],
    })
    expect(product.variants[0]).toEqual({
      id: 'x1',
      sku: 'K-1',
      name: { az: '2 kg', en: '', ru: '' },
      price: '12.50',
      compareAtPrice: null,
      stock: 3,
      weight: '2',
      barcode: null,
    })
  })

  it('sends image addresses, the vendor and translated text', () => {
    const values = emptyProductForm()
    values.vendorId = 'v1'
    values.images = [{ id: 'm1', url: 'https://cdn.test/a.webp' }]
    const request = toApiProduct(formToInput(values))
    expect(request.vendorId).toBe('v1')
    expect(request.images).toEqual(['https://cdn.test/a.webp'])
    expect(request.name).toEqual({ az: '', en: '', ru: '' })
    expect(request.variants[0]).toMatchObject({ active: true })
    expect(request.variants[0]).not.toHaveProperty('id')
    expect(toApiProduct({ ...formToInput(values), vendorId: null }).vendorId).toBeNull()
  })
})

describe('product server errors', () => {
  it('puts single-text errors on the Azerbaijani field and ignores unknown fields', () => {
    expect(productErrorPath('name')).toBe('name.az')
    expect(productErrorPath('name.ru')).toBe('name.ru')
    expect(productErrorPath('description')).toBe('description.az')
    expect(productErrorPath('variants.2.name')).toBe('variants.2.name.az')
    expect(productErrorPath('variants.2.price')).toBe('variants.2.price')
    expect(productErrorPath('categoryId')).toBe('categoryId')
    expect(productErrorPath('images.0.<list element>')).toBeNull()
    expect(productErrorPath('attributes')).toBeNull()
  })
})

describe('variant sync', () => {
  it('creates new variants, updates changed ones and removes the missing ones', () => {
    const [first, second] = mockProduct('00000000-0000-4000-8000-000000000501').variants
    if (!first || !second) throw new Error('mock product needs two variants')
    const changed = { ...first, stock: first.stock + 1 }
    const added = { ...first, id: null, sku: 'NEW-1' }
    expect(planVariantSync([first, second], [changed, added])).toEqual({ create: [added], update: [changed], remove: [second.id] })
    expect(planVariantSync([first, second], [first, second])).toEqual({ create: [], update: [], remove: [] })
  })
})

describe('import template', () => {
  it('starts with every column and quotes nothing it does not need to', () => {
    const [header, ...rows] = importTemplate().trimEnd().split('\r\n')
    expect(header).toBe(IMPORT_COLUMNS.join(','))
    expect(rows).toHaveLength(2)
    expect(rows.every((row) => row.split(',').length === IMPORT_COLUMNS.length)).toBe(true)
  })

  it('translates known error codes only', () => {
    expect(importCodeKey('TAKEN')).toBe('import.codes.TAKEN')
    expect(importCodeKey('SOMETHING_NEW')).toBe('import.codes.OTHER')
  })
})
