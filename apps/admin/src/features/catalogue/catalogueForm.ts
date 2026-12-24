import { z } from 'zod'
import type { ConflictRule } from '@/services/serverErrors'
import { CATEGORY_PET_TYPES, type Brand, type BrandInput, type Category, type CategoryInput } from '@/types/catalog'

const MAX_NAME = 160
const MAX_SLUG = 180
const MAX_URL = 500

const optionalName = z.string().trim().max(MAX_NAME, 'validation.tooLong')
const requiredName = optionalName.min(1, 'validation.required')

const slug = z
  .string()
  .trim()
  .max(MAX_SLUG, 'validation.tooLong')
  .regex(/^([a-z0-9]+(-[a-z0-9]+)*)?$/, 'validation.slug')

const imageAddress = z
  .string()
  .trim()
  .max(MAX_URL, 'validation.tooLong')
  .refine((value) => value === '' || isImageAddress(value), 'validation.url')

export const categoryFormSchema = z.object({
  name: z.object({ az: requiredName, en: optionalName, ru: optionalName }),
  slug,
  parentId: z.string(),
  petType: z.enum(['', ...CATEGORY_PET_TYPES]),
  imageUrl: imageAddress,
  active: z.boolean(),
})

export const brandFormSchema = z.object({ name: requiredName, slug, logoUrl: imageAddress })

export type CategoryFormValues = z.infer<typeof categoryFormSchema>
export type BrandFormValues = z.infer<typeof brandFormSchema>

export const SLUG_CONFLICTS: ConflictRule[] = [
  { pattern: /slug already in use/i, path: 'slug', message: 'validation.slugInUse' },
]

export function isImageAddress(value: string): boolean {
  return /^https?:\/\/\S+$/i.test(value) && URL.canParse(value)
}

function orNull(value: string): string | null {
  const trimmed = value.trim()
  return trimmed === '' ? null : trimmed
}

export function categoryToForm(category: Category | null, parentId: string | null): CategoryFormValues {
  return {
    name: { az: '', en: '', ru: '', ...category?.name },
    slug: category?.slug ?? '',
    parentId: (category === null ? parentId : category.parentId) ?? '',
    petType: category?.petType ?? '',
    imageUrl: category?.imageUrl ?? '',
    active: category?.active ?? true,
  }
}

export function categoryToInput(values: CategoryFormValues, sortOrder: number): CategoryInput {
  return {
    name: { az: values.name.az.trim(), en: orNull(values.name.en), ru: orNull(values.name.ru) },
    slug: orNull(values.slug),
    parentId: orNull(values.parentId),
    imageUrl: orNull(values.imageUrl),
    petType: values.petType === '' ? null : values.petType,
    sortOrder,
    active: values.active,
  }
}

export function brandToForm(brand: Brand | null): BrandFormValues {
  return { name: brand?.name ?? '', slug: brand?.slug ?? '', logoUrl: brand?.logoUrl ?? '' }
}

export function brandToInput(values: BrandFormValues, sortOrder: number): BrandInput {
  return { name: values.name.trim(), slug: orNull(values.slug), logoUrl: orNull(values.logoUrl), sortOrder }
}
