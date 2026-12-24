import { describe, expect, it } from 'vitest'
import { fromApiCategory } from '../catalogueApi'
import { brandFormSchema, brandToForm, brandToInput, categoryFormSchema, categoryToForm, categoryToInput } from '../catalogueForm'

const API_CATEGORY = {
  id: 'c1',
  parentId: 'p1',
  name: 'İt yemi',
  nameTranslations: { az: 'İt yemi', ru: 'Корм' },
  slug: 'it-yemi',
  imageUrl: null,
  petType: 'OTHER' as const,
  sortOrder: 3,
  active: true,
  productCount: 2,
}

function messages(result: { success: boolean; error?: { issues: Array<{ path: PropertyKey[]; message: string }> } }) {
  return (result.error?.issues ?? []).map((issue) => [issue.path.join('.'), issue.message])
}

describe('catalogue forms', () => {
  it('reads category names from the translations and leaves missing languages empty', () => {
    expect(fromApiCategory(API_CATEGORY).name).toEqual({ az: 'İt yemi', en: '', ru: 'Корм' })
  })

  it('keeps every field through the category form', () => {
    const category = fromApiCategory(API_CATEGORY)
    expect(categoryToInput(categoryToForm(category, null), 3)).toEqual({
      name: { az: 'İt yemi', en: null, ru: 'Корм' },
      slug: 'it-yemi',
      parentId: 'p1',
      imageUrl: null,
      petType: 'OTHER',
      sortOrder: 3,
      active: true,
    })
  })

  it('starts a new category under the chosen parent', () => {
    expect(categoryToForm(null, 'p9')).toMatchObject({ parentId: 'p9', active: true, slug: '' })
  })

  it('requires only the Azerbaijani name and accepts an empty slug', () => {
    const form = categoryToForm(null, null)
    expect(messages(categoryFormSchema.safeParse(form))).toEqual([['name.az', 'validation.required']])
    expect(categoryFormSchema.safeParse({ ...form, name: { az: 'Quşlar', en: '', ru: '' } }).success).toBe(true)
  })

  it('rejects bad slugs, long names and unsafe image addresses', () => {
    const form = { ...categoryToForm(null, null), name: { az: 'a'.repeat(161), en: '', ru: '' }, slug: 'Bad Slug', imageUrl: 'javascript:alert(1)' }
    expect(messages(categoryFormSchema.safeParse(form))).toEqual([
      ['name.az', 'validation.tooLong'],
      ['slug', 'validation.slug'],
      ['imageUrl', 'validation.url'],
    ])
  })

  it('validates and converts a brand', () => {
    expect(messages(brandFormSchema.safeParse(brandToForm(null)))).toEqual([['name', 'validation.required']])
    expect(brandToInput({ name: ' Kong ', slug: '', logoUrl: 'https://cdn.test/k.webp' }, 4)).toEqual({
      name: 'Kong',
      slug: null,
      logoUrl: 'https://cdn.test/k.webp',
      sortOrder: 4,
    })
  })
})
