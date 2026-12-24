import type { Brand } from '@/types/catalog'

export type BrandDropPosition = 'before' | 'after'

export function orderedBrands(brands: Brand[]): Brand[] {
  return [...brands].sort((left, right) => left.sortOrder - right.sortOrder)
}

export function moveBrand(brands: Brand[], id: string, targetId: string, position: BrandDropPosition): Brand[] | null {
  const ordered = orderedBrands(brands)
  const moved = ordered.find((brand) => brand.id === id)
  if (moved === undefined || id === targetId) return null
  const next = ordered.filter((brand) => brand.id !== id)
  const target = next.findIndex((brand) => brand.id === targetId)
  if (target === -1) return null
  next.splice(position === 'before' ? target : target + 1, 0, moved)
  if (next.every((brand, index) => brand.id === ordered[index]?.id)) return null
  return next.map((brand, sortOrder) => ({ ...brand, sortOrder }))
}
