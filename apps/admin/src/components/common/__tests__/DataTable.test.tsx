import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import DataTable from '../DataTable'
import { buildCsvFromRows, nextSort, type DataTableColumn } from '../dataTableUtils'
import * as csv from '@/utils/csv'

interface Row {
  id: string
  name: string
  total: string
}

const rows: Row[] = [
  { id: '1', name: 'Bowl, large', total: '10.00' },
  { id: '2', name: 'Leash', total: '5.50' },
]

const columns: DataTableColumn<Row>[] = [
  { id: 'name', header: 'Name', cell: (row) => row.name, csv: (row) => row.name, sortable: true },
  { id: 'total', header: 'Total', cell: (row) => row.total, csv: (row) => row.total },
  { id: 'ui', header: 'Actions', cell: () => 'x' },
]

const baseProps = {
  columns,
  rows,
  getRowId: (row: Row) => row.id,
  page: 0,
  size: 20,
  totalElements: 2,
  totalPages: 1,
  onPageChange: () => undefined,
}

describe('buildCsvFromRows', () => {
  it('exports only columns that define csv and escapes values', () => {
    expect(buildCsvFromRows(columns, rows)).toBe('Name,Total\r\n"Bowl, large",10.00\r\nLeash,5.50')
  })
})

describe('nextSort', () => {
  it('cycles ascending, descending, none', () => {
    const first = nextSort(null, 'name')
    expect(first).toEqual({ id: 'name', direction: 'asc' })
    const second = nextSort(first, 'name')
    expect(second).toEqual({ id: 'name', direction: 'desc' })
    expect(nextSort(second, 'name')).toBeNull()
    expect(nextSort(second, 'total')).toEqual({ id: 'total', direction: 'asc' })
  })
})

describe('DataTable', () => {
  it('renders rows and the range summary', () => {
    render(<DataTable {...baseProps} />)
    expect(screen.getByText('Leash')).toBeInTheDocument()
    expect(screen.getByText('Showing 1-2 of 2')).toBeInTheDocument()
  })

  it('exports the visible rows as CSV', async () => {
    const download = vi.spyOn(csv, 'downloadCsv').mockImplementation(() => undefined)
    render(<DataTable {...baseProps} exportFileName="orders" />)
    await userEvent.click(screen.getByRole('button', { name: 'Export CSV' }))
    expect(download).toHaveBeenCalledWith('orders', 'Name,Total\r\n"Bowl, large",10.00\r\nLeash,5.50')
    download.mockRestore()
  })

  it('exports only selected rows when a selection exists', async () => {
    const download = vi.spyOn(csv, 'downloadCsv').mockImplementation(() => undefined)
    render(<DataTable {...baseProps} selectable selectedIds={['2']} onSelectionChange={() => undefined} />)
    await userEvent.click(screen.getByRole('button', { name: 'Export CSV' }))
    expect(download).toHaveBeenCalledWith('export', 'Name,Total\r\nLeash,5.50')
    download.mockRestore()
  })

  it('shows the empty state', () => {
    render(<DataTable {...baseProps} rows={[]} totalElements={0} />)
    expect(screen.getByText('Nothing here yet')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Export CSV' })).toBeDisabled()
  })

  it('shows the error state with retry', async () => {
    const retry = vi.fn()
    render(<DataTable {...baseProps} rows={[]} error={new Error('boom')} onRetry={retry} />)
    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong')
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(retry).toHaveBeenCalledTimes(1)
  })

  it('shows skeleton rows while loading', () => {
    const { container } = render(<DataTable {...baseProps} rows={[]} isLoading />)
    expect(container.querySelectorAll('.animate-pulse').length).toBeGreaterThan(0)
  })

  it('reports sort changes from sortable headers', async () => {
    const onSortChange = vi.fn()
    render(<DataTable {...baseProps} sort={null} onSortChange={onSortChange} />)
    await userEvent.click(screen.getByRole('button', { name: 'Name' }))
    expect(onSortChange).toHaveBeenCalledWith({ id: 'name', direction: 'asc' })
  })

  it('selects every row on the page', async () => {
    const onSelectionChange = vi.fn()
    render(<DataTable {...baseProps} selectable selectedIds={[]} onSelectionChange={onSelectionChange} />)
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select all rows' }))
    expect(onSelectionChange).toHaveBeenCalledWith(['1', '2'])
  })

  it('paginates', async () => {
    const onPageChange = vi.fn()
    render(<DataTable {...baseProps} page={1} totalPages={3} onPageChange={onPageChange} />)
    await userEvent.click(screen.getByRole('button', { name: 'Next page' }))
    expect(onPageChange).toHaveBeenCalledWith(2)
    await userEvent.click(screen.getByRole('button', { name: 'Previous page' }))
    expect(onPageChange).toHaveBeenCalledWith(0)
  })

  it('propagates search input', async () => {
    const onSearchChange = vi.fn()
    render(<DataTable {...baseProps} search="" onSearchChange={onSearchChange} />)
    await userEvent.type(screen.getByRole('textbox', { name: 'Search' }), 'a')
    expect(onSearchChange).toHaveBeenCalledWith('a')
  })
})
