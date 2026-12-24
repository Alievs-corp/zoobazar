import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from 'sonner'
import type { Brand } from '@/types/catalog'
import BrandsPage from '../BrandsPage'
import { moveBrand } from '../brandOrder'
import { catalogueService } from '../catalogueService'
import { dragTo } from './dragEvents'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock('../catalogueService', () => ({
  catalogueService: {
    brands: vi.fn(),
    createBrand: vi.fn(),
    updateBrand: vi.fn(),
    removeBrand: vi.fn(),
    reorderBrands: vi.fn(),
  },
}))

const service = vi.mocked(catalogueService)

function brand(id: string, name: string, sortOrder: number, productCount = 0): Brand {
  return { id, name, slug: id, logoUrl: null, sortOrder, productCount }
}

const LIST = [brand('kong', 'Kong', 0, 2), brand('acana', 'Acana', 1), brand('tetra', 'Tetra', 2)]

function rowNames(): string[] {
  return screen
    .getAllByRole('row')
    .map((entry) => entry.getAttribute('data-name'))
    .filter((name): name is string => name !== null)
}

async function row(name: string): Promise<HTMLElement> {
  const entry = (await screen.findByText(name, { selector: 'p' })).closest('tr')
  if (entry === null) throw new Error(`No row for ${name}`)
  return entry
}

beforeEach(() => {
  vi.clearAllMocks()
  service.brands.mockResolvedValue(LIST)
  service.reorderBrands.mockImplementation(async (ids) =>
    ids.map((id, index) => ({ ...LIST.find((entry) => entry.id === id)!, sortOrder: index })),
  )
})

describe('brand order', () => {
  it('moves a brand before or after another', () => {
    expect(moveBrand(LIST, 'tetra', 'kong', 'before')?.map((entry) => entry.id)).toEqual(['tetra', 'kong', 'acana'])
    expect(moveBrand(LIST, 'kong', 'acana', 'after')?.map((entry) => entry.id)).toEqual(['acana', 'kong', 'tetra'])
  })

  it('returns nothing when the order stays the same', () => {
    expect(moveBrand(LIST, 'kong', 'kong', 'after')).toBeNull()
    expect(moveBrand(LIST, 'kong', 'acana', 'before')).toBeNull()
  })
})

describe('brands page', () => {
  it('saves the full order after a drag', async () => {
    render(<BrandsPage />)
    dragTo(await row('Tetra'), await row('Kong'), 'before')
    await waitFor(() => expect(service.reorderBrands).toHaveBeenCalledWith(['tetra', 'kong', 'acana']))
    expect(rowNames()).toEqual(['Tetra', 'Kong', 'Acana'])
  })

  it('puts the order back when saving it fails', async () => {
    service.reorderBrands.mockRejectedValue(new Error('no'))
    render(<BrandsPage />)
    await userEvent.click(await screen.findByRole('button', { name: 'Move Kong down' }))
    await waitFor(() => expect(toast.error).toHaveBeenCalled())
    expect(rowNames()).toEqual(['Kong', 'Acana', 'Tetra'])
  })

  it('sorts by name and locks reordering while sorted', async () => {
    render(<BrandsPage />)
    await row('Kong')
    await userEvent.click(screen.getByRole('button', { name: 'Brand' }))
    expect(rowNames()).toEqual(['Acana', 'Kong', 'Tetra'])
    expect(screen.queryByRole('button', { name: 'Move Kong down' })).not.toBeInTheDocument()
  })

  it('filters brands without products', async () => {
    render(<BrandsPage />)
    await row('Kong')
    await userEvent.selectOptions(screen.getByLabelText('Products'), 'without')
    expect(rowNames()).toEqual(['Acana', 'Tetra'])
  })

  it('refuses to delete a brand with products', async () => {
    render(<BrandsPage />)
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Kong' }))
    expect(toast.error).toHaveBeenCalledWith('Kong has 2 products. Give them another brand first.')
    expect(service.removeBrand).not.toHaveBeenCalled()
  })

  it('adds a brand at the end', async () => {
    service.createBrand.mockResolvedValue(brand('orijen', 'Orijen', 3))
    render(<BrandsPage />)
    await userEvent.click(await screen.findByRole('button', { name: 'Add brand' }))
    const dialog = await screen.findByRole('dialog')
    await userEvent.type(within(dialog).getByLabelText(/^Name/), 'Orijen')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(rowNames()).toEqual(['Kong', 'Acana', 'Tetra', 'Orijen']))
    expect(service.createBrand).toHaveBeenCalledWith({ name: 'Orijen', slug: null, logoUrl: null, sortOrder: 3 })
  })
})
