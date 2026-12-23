import { z } from 'zod'
import { isMoney, normalizeMoney } from '@/utils/money'
import type { ConflictRule } from '@/services/serverErrors'
import { PET_TYPES, PRODUCT_STATUSES, type Product, type ProductInput, type ProductVariant } from '@/types/catalog'

const requiredText = z.string().trim().min(1, 'validation.required')

const localizedRequired = z.object({
  az: requiredText,
  en: requiredText,
  ru: requiredText,
})

const localizedOptional = z.object({
  az: z.string(),
  en: z.string(),
  ru: z.string(),
})

const moneyText = z.string().trim().refine(isMoney, 'validation.money')

const optionalMoneyText = z
  .string()
  .trim()
  .refine((value) => value === '' || isMoney(value), 'validation.money')

export const variantSchema = z.object({
  id: z.string().nullable(),
  sku: requiredText,
  name: localizedRequired,
  price: moneyText,
  compareAtPrice: optionalMoneyText,
  stock: z.number('validation.number').int('validation.integer').min(0, 'validation.min0'),
  weight: z.string().trim(),
  barcode: z.string().trim(),
})

export const productFormSchema = z.object({
  vendorId: z.string(),
  categoryId: requiredText,
  brandId: z.string(),
  name: localizedRequired,
  slug: z
    .string()
    .trim()
    .min(1, 'validation.required')
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'validation.slug'),
  description: localizedOptional,
  status: z.enum(PRODUCT_STATUSES),
  petType: z.enum(PET_TYPES),
  images: z.array(z.object({ id: z.string(), url: z.string() })),
  variants: z.array(variantSchema).min(1, 'validation.variantRequired'),
})

export type ProductFormValues = z.infer<typeof productFormSchema>
export type VariantFormValues = z.infer<typeof variantSchema>

export function emptyVariant(): VariantFormValues {
  return {
    id: null,
    sku: '',
    name: { az: '', en: '', ru: '' },
    price: '',
    compareAtPrice: '',
    stock: 0,
    weight: '',
    barcode: '',
  }
}

export function emptyProductForm(): ProductFormValues {
  return {
    vendorId: '',
    categoryId: '',
    brandId: '',
    name: { az: '', en: '', ru: '' },
    slug: '',
    description: { az: '', en: '', ru: '' },
    status: 'DRAFT',
    petType: 'DOG',
    images: [],
    variants: [emptyVariant()],
  }
}

export function productToForm(product: Product): ProductFormValues {
  return {
    vendorId: product.vendorId,
    categoryId: product.categoryId,
    brandId: product.brandId ?? '',
    name: { ...product.name },
    slug: product.slug,
    description: { ...product.description },
    status: product.status,
    petType: product.petType,
    images: product.images.map((image) => ({ id: image.id, url: image.url })),
    variants: product.variants.map((variant) => ({
      id: variant.id,
      sku: variant.sku,
      name: { ...variant.name },
      price: variant.price,
      compareAtPrice: variant.compareAtPrice ?? '',
      stock: variant.stock,
      weight: variant.weight ?? '',
      barcode: variant.barcode ?? '',
    })),
  }
}

export function formToInput(values: ProductFormValues): ProductInput {
  return {
    vendorId: values.vendorId === '' ? null : values.vendorId,
    categoryId: values.categoryId,
    brandId: values.brandId === '' ? null : values.brandId,
    name: values.name,
    slug: values.slug,
    description: values.description,
    status: values.status,
    petType: values.petType,
    images: values.images.map((image) => image.url),
    variants: values.variants.map((variant) => ({
      id: variant.id,
      sku: variant.sku,
      name: variant.name,
      price: normalizeMoney(variant.price),
      compareAtPrice: variant.compareAtPrice === '' ? null : normalizeMoney(variant.compareAtPrice),
      stock: variant.stock,
      weight: variant.weight === '' ? null : variant.weight,
      barcode: variant.barcode === '' ? null : variant.barcode,
    })),
  }
}

const PRODUCT_ROOTS = ['vendorId', 'categoryId', 'brandId', 'name', 'slug', 'description', 'status', 'petType', 'variants']
const LOCALIZED_PATHS = [/^name$/, /^description$/, /^variants\.\d+\.name$/]

export function productErrorPath(path: string): string | null {
  const root = path.split('.')[0] ?? ''
  if (!PRODUCT_ROOTS.includes(root)) return null
  return LOCALIZED_PATHS.some((pattern) => pattern.test(path)) ? `${path}.az` : path
}

export const PRODUCT_CONFLICTS: ConflictRule[] = [
  { pattern: /slug already in use/i, path: 'slug', message: 'validation.slugTaken' },
  { pattern: /sku already in use/i, path: 'variants', message: 'validation.skuTaken' },
  { pattern: /category not found/i, path: 'categoryId', message: 'validation.notFound' },
  { pattern: /brand not found/i, path: 'brandId', message: 'validation.notFound' },
  { pattern: /vendor not found|vendorid is required/i, path: 'vendorId', message: 'validation.vendorRequired' },
  { pattern: /at least one variant/i, path: 'variants', message: 'validation.variantRequired' },
]

export interface VariantSyncPlan {
  create: ProductVariant[]
  update: ProductVariant[]
  remove: string[]
}

function sameVariant(left: ProductVariant, right: ProductVariant): boolean {
  return JSON.stringify({ ...left, id: null }) === JSON.stringify({ ...right, id: null })
}

export function planVariantSync(before: ProductVariant[], after: ProductVariant[]): VariantSyncPlan {
  const kept = new Set(after.map((variant) => variant.id).filter((id): id is string => id !== null))
  const previous = new Map(before.flatMap((variant) => (variant.id === null ? [] : [[variant.id, variant] as const])))
  return {
    create: after.filter((variant) => variant.id === null || !previous.has(variant.id)),
    update: after.filter((variant) => {
      if (variant.id === null) return false
      const old = previous.get(variant.id)
      return old !== undefined && !sameVariant(old, variant)
    }),
    remove: [...previous.keys()].filter((id) => !kept.has(id)),
  }
}
