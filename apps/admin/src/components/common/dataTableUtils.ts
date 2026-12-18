import type { ReactNode } from 'react'
import { toCsv, type CsvCell } from '@/utils/csv'
import type { SortState } from '@/hooks/useTableState'

export interface DataTableColumn<T> {
  id: string
  header: string
  cell: (row: T) => ReactNode
  csv?: (row: T) => CsvCell
  sortable?: boolean
  hideable?: boolean
  defaultHidden?: boolean
  className?: string
}

export const PAGE_SIZE_OPTIONS = [10, 20, 50, 100]

export function nextSort(current: SortState | null | undefined, id: string): SortState | null {
  if (!current || current.id !== id) return { id, direction: 'asc' }
  if (current.direction === 'asc') return { id, direction: 'desc' }
  return null
}

export function buildCsvFromRows<T>(columns: DataTableColumn<T>[], rows: T[]): string {
  const exportable = columns.filter((column) => column.csv)
  return toCsv(
    exportable.map((column) => ({ header: column.header, value: (row: T) => column.csv?.(row) })),
    rows,
  )
}
