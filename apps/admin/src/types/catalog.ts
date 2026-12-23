import type { LocalizedText, Money, Uuid } from './api'

export const PRODUCT_STATUSES = ['DRAFT', 'ACTIVE', 'ARCHIVED'] as const
export type ProductStatus = (typeof PRODUCT_STATUSES)[number]

export const PET_TYPES = ['DOG', 'CAT', 'BIRD', 'FISH', 'SMALL_PET', 'REPTILE'] as const
export type PetType = (typeof PET_TYPES)[number]

export interface ProductVariant {
  id: Uuid | null
  sku: string
  name: LocalizedText
  price: Money
  compareAtPrice: Money | null
  stock: number
  weight: string | null
  barcode: string | null
}

export interface ProductImage {
  id: Uuid
  url: string
}

export interface Product {
  id: Uuid
  vendorId: Uuid
  vendorName: string
  categoryId: Uuid
  categoryName: string
  brandId: Uuid | null
  brandName: string | null
  name: LocalizedText
  slug: string
  description: LocalizedText
  status: ProductStatus
  petType: PetType
  images: ProductImage[]
  variants: ProductVariant[]
  rating: number
  createdAt: string
}

export interface ProductInput {
  vendorId: Uuid | null
  categoryId: Uuid
  brandId: Uuid | null
  name: LocalizedText
  slug: string
  description: LocalizedText
  status: ProductStatus
  petType: PetType
  images: string[]
  variants: ProductVariant[]
}

export interface Category {
  id: Uuid
  name: LocalizedText
}

export interface Brand {
  id: Uuid
  name: string
}

export interface VendorOption {
  id: Uuid
  name: string
}
