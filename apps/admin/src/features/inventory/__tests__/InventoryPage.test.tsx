import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { AxiosError, type AxiosResponse } from 'axios'
import type { InventoryItem } from '@/types/inventory'
import InventoryPage from '../InventoryPage'
import { inventoryService } from '../inventoryService'

vi.mock('../inventoryService', () => ({
  inventoryService: { list: vi.fn(), summary: vi.fn(), history: vi.fn(), adjust: vi.fn(), setThreshold: vi.fn() },
}))

const service = vi.mocked(inventoryService)

function item(sku: string, stock: number, level: InventoryItem['level']): InventoryItem {
  return {
    variantId: `v-${sku}`,
    productId: `p-${sku}`,
    productName: `Product ${sku}`,
    variantName: '2 kg',
    sku,
    vendorName: 'Shop A',
    productStatus: 'ACTIVE',
    active: true,
    stock,
    lowStockThreshold: 5,
    level,
  }
}

const ITEMS = [item('KIB-1', 20, 'OK'), item('LEA-1', 4, 'LOW'), item('LIT-1', 0, 'OUT')]

function renderPage() {
  render(
    <MemoryRouter>
      <InventoryPage />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  service.list.mockResolvedValue({ content: ITEMS, page: 0, size: 20, totalElements: 3, totalPages: 1 })
  service.summary.mockResolvedValue({ total: 3, low: 1, out: 1 })
  service.adjust.mockResolvedValue(item('LEA-1', 14, 'OK'))
  service.setThreshold.mockResolvedValue(item('LEA-1', 4, 'OK'))
})

describe('inventory page', () => {
  it('shows stock, alert level and level badge for each variant', async () => {
    renderPage()
    const row = (await screen.findByText('LEA-1')).closest('tr')!
    expect(within(row).getByText('4')).toBeInTheDocument()
    expect(within(row).getByText('Low')).toBeInTheDocument()
  })

  it('warns about low stock and filters to it', async () => {
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: '1 low' }))
    await waitFor(() => expect(service.list).toHaveBeenLastCalledWith(expect.objectContaining({ level: 'LOW', page: 0 })))
    expect(screen.getByLabelText('Stock level')).toHaveValue('LOW')
  })

  it('shows no warning when nothing is low', async () => {
    service.summary.mockResolvedValue({ total: 3, low: 0, out: 0 })
    renderPage()
    await screen.findByText('LEA-1')
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('saves an adjustment and reloads the list and the warning', async () => {
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: 'Adjust stock of LEA-1' }))
    const dialog = await screen.findByRole('dialog')
    await userEvent.type(within(dialog).getByLabelText(/Quantity/), '10')
    await userEvent.selectOptions(within(dialog).getByLabelText(/Reason/), 'RECEIVED')
    expect(within(dialog).getByText('4 → 14')).toBeInTheDocument()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(service.adjust).toHaveBeenCalledWith('v-LEA-1', { delta: 10, reason: 'RECEIVED', note: null })
    expect(service.list).toHaveBeenCalledTimes(2)
    expect(service.summary).toHaveBeenCalledTimes(2)
  })

  it('drops a reason that does not fit after changing direction', async () => {
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: 'Adjust stock of LEA-1' }))
    const dialog = await screen.findByRole('dialog')
    await userEvent.type(within(dialog).getByLabelText(/Quantity/), '1')
    await userEvent.selectOptions(within(dialog).getByLabelText(/Reason/), 'RECEIVED')
    await userEvent.selectOptions(within(dialog).getByLabelText(/Change/), 'remove')
    expect(within(dialog).getByLabelText(/Reason/)).toHaveValue('')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
    expect(await within(dialog).findByText('This field is required')).toBeInTheDocument()
    expect(service.adjust).not.toHaveBeenCalled()
  })

  it('explains when orders took the stock in the meantime', async () => {
    const response = { status: 409, data: { success: false, message: 'Only 1 left in stock', data: null } } as AxiosResponse
    service.adjust.mockRejectedValue(new AxiosError('failed', undefined, undefined, undefined, response))
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: 'Adjust stock of LEA-1' }))
    const dialog = await screen.findByRole('dialog')
    await userEvent.selectOptions(within(dialog).getByLabelText(/Change/), 'remove')
    await userEvent.type(within(dialog).getByLabelText(/Quantity/), '3')
    await userEvent.selectOptions(within(dialog).getByLabelText(/Reason/), 'LOST')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
    expect(await within(dialog).findByText('There is not that much in stock')).toBeInTheDocument()
  })

  it('changes the alert level of one variant', async () => {
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: 'Change the alert level of LEA-1' }))
    const input = within(await screen.findByRole('dialog')).getByLabelText(/Alert level/)
    await userEvent.clear(input)
    await userEvent.type(input, '3')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(service.setThreshold).toHaveBeenCalledWith('v-LEA-1', 3))
  })

  it('shows who changed the stock and why, page by page', async () => {
    service.history.mockImplementation(async (_id, page) => ({
      content: [
        { id: `h${page}`, delta: -3, stockAfter: 4, reason: 'DAMAGED', note: `note ${page}`, actorName: 'Aysel', createdAt: '2026-12-20T10:00:00Z' },
      ],
      page,
      size: 10,
      totalElements: 11,
      totalPages: 2,
    }))
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: 'Stock history of LEA-1' }))
    const dialog = await screen.findByRole('dialog')
    expect(await within(dialog).findByText('Aysel')).toBeInTheDocument()
    expect(within(dialog).getByText('Damaged')).toBeInTheDocument()
    expect(within(dialog).getByText('−3')).toBeInTheDocument()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Next page' }))
    expect(await within(dialog).findByText('note 1')).toBeInTheDocument()
  })
})
