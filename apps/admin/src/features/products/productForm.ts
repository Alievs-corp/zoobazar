import { z } from 'zod'
import { isMoney, normalizeMoney } from '@/utils/money'
import { PET_TYPES, PRODUCT_STATUSES, type Product, type ProductInput } from '@/types/catalog'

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
    categoryId: values.categoryId,
    brandId: values.brandId === '' ? null : values.brandId,
    name: values.name,
    slug: values.slug,
    description: values.description,
    status: values.status,
    petType: values.petType,
    imageIds: values.images.map((image) => image.id),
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
