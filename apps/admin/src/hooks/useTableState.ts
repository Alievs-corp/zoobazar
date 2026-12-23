import { useCallback, useMemo, useState } from 'react'
import { useDebouncedValue } from './useDebouncedValue'

export interface SortState {
  id: string
  direction: 'asc' | 'desc'
}

export interface TableState {
  page: number
  size: number
  sort: SortState | null
  search: string
  debouncedSearch: string
  setPage: (page: number) => void
  setSize: (size: number) => void
  setSort: (sort: SortState | null) => void
  setSearch: (search: string) => void
  resetPage: () => void
  sortParam: string | undefined
}

export function useTableState(initialSize: number = 20, initialSort: SortState | null = null, initialSearch: string = ''): TableState {
  const [page, setPage] = useState(0)
  const [size, setSizeState] = useState(initialSize)
  const [sort, setSortState] = useState<SortState | null>(initialSort)
  const [search, setSearchState] = useState(initialSearch)
  const debouncedSearch = useDebouncedValue(search)

  const setSize = useCallback((next: number) => {
    setSizeState(next)
    setPage(0)
  }, [])
  const setSort = useCallback((next: SortState | null) => {
    setSortState(next)
    setPage(0)
  }, [])
  const setSearch = useCallback((next: string) => {
    setSearchState(next)
    setPage(0)
  }, [])
  const resetPage = useCallback(() => setPage(0), [])

  const sortParam = useMemo(() => (sort ? `${sort.id},${sort.direction}` : undefined), [sort])

  return { page, size, sort, search, debouncedSearch, setPage, setSize, setSort, setSearch, resetPage, sortParam }
}
