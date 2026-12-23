import type { LocalizedText } from '@/types/api'
import type { PetType, Product, ProductInput, ProductStatus, ProductVariant } from '@/types/catalog'

interface ApiNamedRef {
  id: string
  name: string
  slug: string
}

export interface ApiVariant {
  id: string
  sku: string
  name: string | null
  nameTranslations?: Partial<LocalizedText> | null
  price: string
  compareAtPrice: string | null
  stock: number
  weight: number | string | null
  barcode: string | null
  active: boolean
}

export interface ApiProductDetail {
  id: string
  slug: string
  name: string
  nameTranslations?: Partial<LocalizedText> | null
  description: string | null
  descriptionTranslations?: Partial<LocalizedText> | null
  status: ProductStatus
  petType: PetType | null
  images: string[]
  brand: ApiNamedRef | null
  category: ApiNamedRef
  vendor: ApiNamedRef
  rating: number
  variants: ApiVariant[]
}

export interface ApiVariantRequest {
  sku: string
  name: LocalizedText
  price: string
  compareAtPrice: string | null
  stock: number
  weight: string | null
  barcode: string | null
  active: boolean
}

export interface ApiProductRequest {
  name: LocalizedText
  slug: string
  categoryId: string
  brandId: string | null
  vendorId: string | null
  description: LocalizedText
  petType: PetType
  status: ProductStatus
  images: string[]
  variants: ApiVariantRequest[]
}

export function toLocalizedText(translations: Partial<LocalizedText> | null | undefined, fallback: string | null): LocalizedText {
  const text = { az: translations?.az ?? '', en: translations?.en ?? '', ru: translations?.ru ?? '' }
  if (text.az === '' && text.en === '' && text.ru === '') text.az = fallback ?? ''
  return text
}

function fromApiVariant(variant: ApiVariant): ProductVariant {
  return {
    id: variant.id,
    sku: variant.sku,
    name: toLocalizedText(variant.nameTranslations, variant.name),
    price: variant.price,
    compareAtPrice: variant.compareAtPrice,
    stock: variant.stock,
    weight: variant.weight === null ? null : String(variant.weight),
    barcode: variant.barcode,
  }
}

export function fromApiProduct(detail: ApiProductDetail): Product {
  return {
    id: detail.id,
    vendorId: detail.vendor.id,
    vendorName: detail.vendor.name,
    categoryId: detail.category.id,
    categoryName: detail.category.name,
    brandId: detail.brand?.id ?? null,
    brandName: detail.brand?.name ?? null,
    name: toLocalizedText(detail.nameTranslations, detail.name),
    slug: detail.slug,
    description: toLocalizedText(detail.descriptionTranslations, detail.description),
    status: detail.status,
    petType: detail.petType ?? 'DOG',
    images: detail.images.map((url) => ({ id: url, url })),
    variants: detail.variants.map(fromApiVariant),
    rating: detail.rating,
    createdAt: '',
  }
}

export function toApiVariant(variant: ProductVariant): ApiVariantRequest {
  return {
    sku: variant.sku,
    name: variant.name,
    price: variant.price,
    compareAtPrice: variant.compareAtPrice,
    stock: variant.stock,
    weight: variant.weight,
    barcode: variant.barcode,
    active: true,
  }
}

export function toApiProduct(input: ProductInput): ApiProductRequest {
  return {
    name: input.name,
    slug: input.slug,
    categoryId: input.categoryId,
    brandId: input.brandId,
    vendorId: input.vendorId,
    description: input.description,
    petType: input.petType,
    status: input.status,
    images: input.images,
    variants: input.variants.map(toApiVariant),
  }
}
