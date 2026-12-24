import { useMemo, useState, type HTMLAttributes, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ArrowDown2,
  ArrowLeft2,
  ArrowRight2,
  ArrowUp2,
  Export,
  Eye,
  SearchNormal1,
  Warning2,
  Box1,
} from 'iconsax-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { cn } from '@/lib/utils'
import { downloadCsv } from '@/utils/csv'
import { PAGE_SIZE_OPTIONS, buildCsvFromRows, nextSort, type DataTableColumn } from './dataTableUtils'
import type { SortState } from '@/hooks/useTableState'

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[]
  rows: T[]
  getRowId: (row: T) => string
  isLoading?: boolean
  error?: unknown
  onRetry?: () => void
  page: number
  size: number
  totalElements: number
  totalPages: number
  onPageChange: (page: number) => void
  onSizeChange?: (size: number) => void
  sort?: SortState | null
  onSortChange?: (sort: SortState | null) => void
  search?: string
  onSearchChange?: (value: string) => void
  searchPlaceholder?: string
  filters?: ReactNode
  actions?: ReactNode
  selectable?: boolean
  selectedIds?: string[]
  onSelectionChange?: (ids: string[]) => void
  onRowClick?: (row: T) => void
  rowProps?: (row: T) => HTMLAttributes<HTMLTableRowElement> & { 'data-name'?: string }
  exportFileName?: string
  emptyTitle?: string
  emptyDescription?: string
}

export default function DataTable<T>({
  columns,
  rows,
  getRowId,
  isLoading = false,
  error,
  onRetry,
  page,
  size,
  totalElements,
  totalPages,
  onPageChange,
  onSizeChange,
  sort,
  onSortChange,
  search,
  onSearchChange,
  searchPlaceholder,
  filters,
  actions,
  selectable = false,
  selectedIds = [],
  onSelectionChange,
  onRowClick,
  rowProps,
  exportFileName = 'export',
  emptyTitle,
  emptyDescription,
}: DataTableProps<T>) {
  const { t } = useTranslation()
  const [hidden, setHidden] = useState<string[]>(() =>
    columns.filter((column) => column.defaultHidden).map((column) => column.id),
  )

  const visibleColumns = useMemo(() => columns.filter((column) => !hidden.includes(column.id)), [columns, hidden])
  const hideableColumns = columns.filter((column) => column.hideable !== false)
  const pageIds = rows.map(getRowId)
  const allSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id))
  const someSelected = pageIds.some((id) => selectedIds.includes(id))
  const hasError = error !== undefined && error !== null
  const showSkeleton = isLoading && rows.length === 0
  const colSpan = visibleColumns.length + (selectable ? 1 : 0)

  const toggleAll = () => {
    if (!onSelectionChange) return
    if (allSelected) onSelectionChange(selectedIds.filter((id) => !pageIds.includes(id)))
    else onSelectionChange(Array.from(new Set([...selectedIds, ...pageIds])))
  }

  const toggleRow = (id: string) => {
    if (!onSelectionChange) return
    onSelectionChange(selectedIds.includes(id) ? selectedIds.filter((value) => value !== id) : [...selectedIds, id])
  }

  const exportCsv = () => {
    const source = selectedIds.length > 0 ? rows.filter((row) => selectedIds.includes(getRowId(row))) : rows
    downloadCsv(exportFileName, buildCsvFromRows(columns, source))
  }

  const from = totalElements === 0 ? 0 : page * size + 1
  const to = Math.min((page + 1) * size, totalElements)

  return (
    <div className="rounded-md border border-border bg-surface">
      <div className="flex flex-wrap items-center gap-2 border-b border-border p-3">
        {onSearchChange && (
          <div className="relative w-full max-w-xs">
            <SearchNormal1
              size={16}
              color="currentColor"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone"
            />
            <Input
              value={search ?? ''}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder={searchPlaceholder ?? t('table.searchPlaceholder')}
              aria-label={searchPlaceholder ?? t('table.searchPlaceholder')}
              className="h-9 pl-9"
            />
          </div>
        )}
        {filters && <div className="flex flex-wrap items-center gap-2">{filters}</div>}
        <div className="ml-auto flex items-center gap-2">
          {selectedIds.length > 0 && (
            <span className="text-sm text-graphite">{t('table.selected', { count: selectedIds.length })}</span>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <Eye size={16} color="currentColor" />
                {t('table.columns')}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>{t('table.toggleColumns')}</DropdownMenuLabel>
              {hideableColumns.map((column) => (
                <DropdownMenuCheckboxItem
                  key={column.id}
                  checked={!hidden.includes(column.id)}
                  onSelect={(event) => event.preventDefault()}
                  onCheckedChange={(checked) =>
                    setHidden((current) =>
                      checked ? current.filter((id) => id !== column.id) : [...current, column.id],
                    )
                  }
                >
                  {column.header}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <Button variant="outline" size="sm" onClick={exportCsv} disabled={rows.length === 0}>
            <Export size={16} color="currentColor" />
            {t('table.exportCsv')}
          </Button>
          {actions}
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {selectable && (
              <TableHead className="w-10">
                <Checkbox
                  checked={allSelected ? true : someSelected ? 'indeterminate' : false}
                  onCheckedChange={toggleAll}
                  aria-label={t('table.selectAll')}
                />
              </TableHead>
            )}
            {visibleColumns.map((column) => {
              const active = sort?.id === column.id
              const sortable = column.sortable && onSortChange
              return (
                <TableHead
                  key={column.id}
                  className={column.className}
                  aria-sort={active ? (sort?.direction === 'asc' ? 'ascending' : 'descending') : undefined}
                >
                  {sortable ? (
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 uppercase hover:text-ink"
                      onClick={() => onSortChange(nextSort(sort, column.id))}
                    >
                      {column.header}
                      {active &&
                        (sort?.direction === 'asc' ? (
                          <ArrowUp2 size={12} color="currentColor" />
                        ) : (
                          <ArrowDown2 size={12} color="currentColor" />
                        ))}
                    </button>
                  ) : (
                    column.header
                  )}
                </TableHead>
              )
            })}
          </TableRow>
        </TableHeader>
        <TableBody>
          {showSkeleton &&
            Array.from({ length: 5 }, (_, index) => (
              <TableRow key={index}>
                <TableCell colSpan={colSpan}>
                  <Skeleton className="h-5 w-full" />
                </TableCell>
              </TableRow>
            ))}
          {!showSkeleton && hasError && (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={colSpan}>
                <div role="alert" className="flex flex-col items-center gap-2 py-10 text-center">
                  <Warning2 size={28} color="currentColor" className="text-danger" />
                  <p className="text-sm font-semibold text-ink">{t('states.errorTitle')}</p>
                  <p className="text-sm text-stone">{t('states.errorDescription')}</p>
                  {onRetry && (
                    <Button variant="outline" size="sm" onClick={onRetry}>
                      {t('actions.retry')}
                    </Button>
                  )}
                </div>
              </TableCell>
            </TableRow>
          )}
          {!showSkeleton && !hasError && rows.length === 0 && (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={colSpan}>
                <div className="flex flex-col items-center gap-2 py-10 text-center">
                  <Box1 size={28} color="currentColor" className="text-stone" />
                  <p className="text-sm font-semibold text-ink">{emptyTitle ?? t('states.emptyTitle')}</p>
                  <p className="text-sm text-stone">{emptyDescription ?? t('states.emptyDescription')}</p>
                </div>
              </TableCell>
            </TableRow>
          )}
          {!showSkeleton &&
            !hasError &&
            rows.map((row) => {
              const id = getRowId(row)
              const selected = selectedIds.includes(id)
              const extra = rowProps?.(row)
              return (
                <TableRow
                  key={id}
                  {...extra}
                  data-state={selected ? 'selected' : undefined}
                  className={cn(isLoading && 'opacity-60', onRowClick && 'cursor-pointer', extra?.className)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                >
                  {selectable && (
                    <TableCell onClick={(event) => event.stopPropagation()}>
                      <Checkbox
                        checked={selected}
                        onCheckedChange={() => toggleRow(id)}
                        aria-label={t('table.selectRow')}
                      />
                    </TableCell>
                  )}
                  {visibleColumns.map((column) => (
                    <TableCell key={column.id} className={column.className}>
                      {column.cell(row)}
                    </TableCell>
                  ))}
                </TableRow>
              )
            })}
        </TableBody>
      </Table>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border p-3 text-sm text-graphite">
        <span>{t('table.showing', { from, to, total: totalElements })}</span>
        <div className="flex items-center gap-2">
          {onSizeChange && (
            <Select
              value={size}
              onChange={(event) => onSizeChange(Number(event.target.value))}
              aria-label={t('table.rowsPerPage')}
              className="h-8 w-20"
            >
              {PAGE_SIZE_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </Select>
          )}
          <Button
            variant="outline"
            size="iconSm"
            aria-label={t('table.previous')}
            disabled={page <= 0}
            onClick={() => onPageChange(page - 1)}
          >
            <ArrowLeft2 size={16} color="currentColor" />
          </Button>
          <span>{t('table.pageOf', { page: page + 1, total: Math.max(totalPages, 1) })}</span>
          <Button
            variant="outline"
            size="iconSm"
            aria-label={t('table.next')}
            disabled={page + 1 >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            <ArrowRight2 size={16} color="currentColor" />
          </Button>
        </div>
      </div>
    </div>
  )
}
