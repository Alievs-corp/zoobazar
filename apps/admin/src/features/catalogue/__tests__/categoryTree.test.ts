import { describe, expect, it } from 'vitest'
import type { Category } from '@/types/catalog'
import {
  changedPositions,
  descendantIds,
  dropPosition,
  filterCategories,
  flattenTree,
  moveCategory,
  nextSortOrder,
  shiftCategory,
} from '../categoryTree'

function category(id: string, parentId: string | null, sortOrder: number, extra: Partial<Category> = {}): Category {
  return {
    id,
    parentId,
    sortOrder,
    name: { az: `${id} az`, en: `${id} en`, ru: `${id} ru` },
    slug: id,
    imageUrl: null,
    petType: null,
    active: true,
    productCount: 0,
    ...extra,
  }
}

const TREE = [
  category('dogs', null, 0),
  category('cats', null, 1),
  category('dog-food', 'dogs', 0),
  category('dog-toys', 'dogs', 1),
  category('dry', 'dog-food', 0),
]

function outline(categories: Category[]): string[] {
  return flattenTree(categories).map((row) => '-'.repeat(row.depth) + row.category.id)
}

describe('category tree', () => {
  it('lists children under their parent in sort order', () => {
    expect(outline([...TREE].reverse())).toEqual(['dogs', '-dog-food', '--dry', '-dog-toys', 'cats'])
  })

  it('shows a category whose parent is missing at the top level', () => {
    expect(outline([category('lost', 'gone', 0)])).toEqual(['lost'])
  })

  it('finds every descendant', () => {
    expect([...descendantIds(TREE, 'dogs')].sort()).toEqual(['dog-food', 'dog-toys', 'dry'])
  })

  it('moves a category before a sibling', () => {
    const moved = moveCategory(TREE, 'cats', { id: 'dogs', position: 'before' })
    expect(outline(moved ?? [])).toEqual(['cats', 'dogs', '-dog-food', '--dry', '-dog-toys'])
  })

  it('moves a category after a category in another parent', () => {
    const moved = moveCategory(TREE, 'cats', { id: 'dog-food', position: 'after' })
    expect(outline(moved ?? [])).toEqual(['dogs', '-dog-food', '--dry', '-cats', '-dog-toys'])
  })

  it('moves a category inside another as its last child, with its own children', () => {
    const moved = moveCategory(TREE, 'dog-food', { id: 'cats', position: 'inside' })
    expect(outline(moved ?? [])).toEqual(['dogs', '-dog-toys', 'cats', '-dog-food', '--dry'])
  })

  it('refuses to move a category into itself or its descendants', () => {
    expect(moveCategory(TREE, 'dogs', { id: 'dogs', position: 'inside' })).toBeNull()
    expect(moveCategory(TREE, 'dogs', { id: 'dry', position: 'after' })).toBeNull()
  })

  it('returns nothing when the drop changes nothing', () => {
    expect(moveCategory(TREE, 'cats', { id: 'dogs', position: 'after' })).toBeNull()
  })

  it('shifts a category among its siblings only', () => {
    expect(outline(shiftCategory(TREE, 'dog-toys', -1) ?? [])).toEqual(['dogs', '-dog-toys', '-dog-food', '--dry', 'cats'])
    expect(shiftCategory(TREE, 'dog-food', -1)).toBeNull()
    expect(shiftCategory(TREE, 'cats', 1)).toBeNull()
  })

  it('reports only the positions that changed', () => {
    const moved = moveCategory(TREE, 'dog-toys', { id: 'dog-food', position: 'before' }) ?? []
    expect(changedPositions(TREE, moved)).toEqual([
      { id: 'dog-food', parentId: 'dogs', sortOrder: 1 },
      { id: 'dog-toys', parentId: 'dogs', sortOrder: 0 },
    ])
  })

  it('separates siblings that all share one sort order', () => {
    const flat = [category('a', null, 0), category('b', null, 0), category('c', null, 0)]
    expect(outline(shiftCategory(flat, 'c', -1) ?? [])).toEqual(['a', 'c', 'b'])
  })

  it('puts a new category after its siblings', () => {
    expect(nextSortOrder(TREE, 'dogs')).toBe(2)
    expect(nextSortOrder(TREE, 'dry')).toBe(0)
  })

  it('keeps the ancestors of a search match in any language', () => {
    expect([...filterCategories(TREE, 'DRY RU', '')].sort()).toEqual(['dog-food', 'dogs', 'dry'])
  })

  it('finds dotted and dotless Azerbaijani letters whichever is typed', () => {
    const list = [category('a', null, 0, { name: { az: 'İt yemi', en: '', ru: '' } }), category('b', null, 1, { name: { az: 'Qızıl balıq', en: '', ru: '' } })]
    expect([...filterCategories(list, 'it', '')]).toEqual(['a'])
    expect([...filterCategories(list, 'qizil', '')]).toEqual(['b'])
  })

  it('filters by visibility', () => {
    const withHidden = [...TREE, category('birds', null, 2, { active: false })]
    expect([...filterCategories(withHidden, '', 'hidden')]).toEqual(['birds'])
    expect(filterCategories(withHidden, '', 'active').has('birds')).toBe(false)
  })

  it('reads the drop position from where the pointer is on the row', () => {
    expect(dropPosition(5, 40)).toBe('before')
    expect(dropPosition(20, 40)).toBe('inside')
    expect(dropPosition(38, 40)).toBe('after')
  })
})
