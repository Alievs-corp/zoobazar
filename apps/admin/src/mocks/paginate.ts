import type { Page, PageQuery } from '@/types/api'

export function paginate<T>(items: T[], query: PageQuery): Page<T> {
  const size = Math.max(query.size, 1)
  const page = Math.max(query.page, 0)
  const totalElements = items.length
  return {
    content: items.slice(page * size, page * size + size),
    page,
    size,
    totalElements,
    totalPages: Math.max(Math.ceil(totalElements / size), 1),
  }
}

export function sortBy<T>(items: T[], sort: string | undefined, getters: Record<string, (item: T) => string | number>): T[] {
  if (!sort) return items
  const [field = '', direction = 'asc'] = sort.split(',')
  const getter = getters[field]
  if (!getter) return items
  const factor = direction === 'desc' ? -1 : 1
  return [...items].sort((left, right) => {
    const a = getter(left)
    const b = getter(right)
    if (a < b) return -1 * factor
    if (a > b) return 1 * factor
    return 0
  })
}
