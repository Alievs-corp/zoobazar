import type { Category, CategoryPetType } from '@/types/catalog'

export interface ApiCategory {
  id: string
  parentId: string | null
  name: string
  nameTranslations: { az?: string; en?: string; ru?: string }
  slug: string
  imageUrl: string | null
  petType: CategoryPetType | null
  sortOrder: number
  active: boolean
  productCount: number
}

export function fromApiCategory({ nameTranslations, name, ...rest }: ApiCategory): Category {
  return {
    ...rest,
    name: { az: nameTranslations.az ?? name, en: nameTranslations.en ?? '', ru: nameTranslations.ru ?? '' },
  }
}
