import { LOCALES } from '@/components/common/formUtils'
import type { Category, CategoryPosition } from '@/types/catalog'
import { searchKey } from './searchText'

export type DropPosition = 'before' | 'inside' | 'after'
export type VisibilityFilter = '' | 'active' | 'hidden'

export interface DropTarget {
  id: string
  position: DropPosition
}

export interface CategoryRowData {
  category: Category
  depth: number
  isFirst: boolean
  isLast: boolean
  hasChildren: boolean
}

function parentOf(categories: Category[], category: Category): string | null {
  return categories.some((entry) => entry.id === category.parentId) ? category.parentId : null
}

export function childrenOf(categories: Category[], parentId: string | null): Category[] {
  return categories
    .filter((category) => parentOf(categories, category) === parentId)
    .sort((left, right) => left.sortOrder - right.sortOrder)
}

export function flattenTree(categories: Category[]): CategoryRowData[] {
  const visit = (parentId: string | null, depth: number): CategoryRowData[] =>
    childrenOf(categories, parentId).flatMap((category, index, siblings) => {
      const below = visit(category.id, depth + 1)
      return [
        { category, depth, isFirst: index === 0, isLast: index === siblings.length - 1, hasChildren: below.length > 0 },
        ...below,
      ]
    })
  return visit(null, 0)
}

export function descendantIds(categories: Category[], id: string): Set<string> {
  const found = new Set<string>()
  const visit = (parentId: string) => {
    for (const child of childrenOf(categories, parentId)) {
      found.add(child.id)
      visit(child.id)
    }
  }
  visit(id)
  return found
}

function placeAt(categories: Category[], moved: Category, parentId: string | null, index: number): Category[] | null {
  const before = childrenOf(categories, parentId)
  const siblings = before.filter((category) => category.id !== moved.id)
  siblings.splice(index, 0, moved)
  const unchanged = siblings.length === before.length && siblings.every((category, at) => category.id === before[at]?.id)
  if (unchanged) return null
  const order = new Map(siblings.map((category, at) => [category.id, at]))
  return categories.map((category) => {
    const sortOrder = order.get(category.id)
    return sortOrder === undefined ? category : { ...category, parentId, sortOrder }
  })
}

export function moveCategory(categories: Category[], id: string, target: DropTarget): Category[] | null {
  const moved = categories.find((category) => category.id === id)
  const onto = categories.find((category) => category.id === target.id)
  if (moved === undefined || onto === undefined || id === target.id) return null
  if (descendantIds(categories, id).has(target.id)) return null
  const parentId = target.position === 'inside' ? onto.id : parentOf(categories, onto)
  const siblings = childrenOf(categories, parentId).filter((category) => category.id !== id)
  const targetIndex = siblings.findIndex((category) => category.id === onto.id)
  const index = { inside: siblings.length, before: targetIndex, after: targetIndex + 1 }[target.position]
  return placeAt(categories, moved, parentId, index)
}

export function shiftCategory(categories: Category[], id: string, offset: -1 | 1): Category[] | null {
  const moved = categories.find((category) => category.id === id)
  if (moved === undefined) return null
  const parentId = parentOf(categories, moved)
  const siblings = childrenOf(categories, parentId)
  const index = siblings.findIndex((category) => category.id === id) + offset
  if (index < 0 || index >= siblings.length) return null
  return placeAt(categories, moved, parentId, index)
}

export function changedPositions(before: Category[], after: Category[]): CategoryPosition[] {
  const previous = new Map(before.map((category) => [category.id, category]))
  return after
    .filter((category) => {
      const old = previous.get(category.id)
      return old?.parentId !== category.parentId || old?.sortOrder !== category.sortOrder
    })
    .map(({ id, parentId, sortOrder }) => ({ id, parentId, sortOrder }))
}

export function nextSortOrder(categories: Category[], parentId: string | null): number {
  return childrenOf(categories, parentId).reduce((next, category) => Math.max(next, category.sortOrder + 1), 0)
}

export function filterCategories(categories: Category[], search: string, visibility: VisibilityFilter): Set<string> {
  const term = searchKey(search)
  const visible = new Set<string>()
  for (const category of categories) {
    const texts = [category.slug, ...LOCALES.map((locale) => category.name[locale])]
    const matches = texts.some((text) => searchKey(text).includes(term))
    if (!matches || (visibility !== '' && category.active !== (visibility === 'active'))) continue
    let current: Category | undefined = category
    while (current !== undefined && !visible.has(current.id)) {
      visible.add(current.id)
      const parentId: string | null = current.parentId
      current = categories.find((entry) => entry.id === parentId)
    }
  }
  return visible
}

export function dropPosition(offset: number, height: number): DropPosition {
  if (offset < height / 4) return 'before'
  return offset > (height * 3) / 4 ? 'after' : 'inside'
}
