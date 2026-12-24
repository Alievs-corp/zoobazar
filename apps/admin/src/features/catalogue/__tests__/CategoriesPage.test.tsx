import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError, type AxiosResponse } from 'axios'
import { toast } from 'sonner'
import type { Category } from '@/types/catalog'
import CategoriesPage from '../CategoriesPage'
import { catalogueService } from '../catalogueService'
import { dragTo } from './dragEvents'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock('../catalogueService', () => ({
  catalogueService: {
    categories: vi.fn(),
    createCategory: vi.fn(),
    updateCategory: vi.fn(),
    removeCategory: vi.fn(),
    reorderCategories: vi.fn(),
  },
}))

const service = vi.mocked(catalogueService)

function category(id: string, name: string, parentId: string | null, sortOrder: number, extra: Partial<Category> = {}): Category {
  return {
    id,
    parentId,
    sortOrder,
    name: { az: name, en: name, ru: name },
    slug: id,
    imageUrl: null,
    petType: null,
    active: true,
    productCount: 0,
    ...extra,
  }
}

const LIST = [
  category('dogs', 'Dogs', null, 0),
  category('cats', 'Cats', null, 1, { productCount: 3 }),
  category('food', 'Dog food', 'dogs', 0),
  category('fish', 'Fish', null, 2, { active: false }),
]

function apiError(status: number, message: string, data: unknown = null): AxiosError {
  const response = { status, data: { success: false, message, data } } as AxiosResponse
  return new AxiosError('failed', undefined, undefined, undefined, response)
}

function rowNames(): string[] {
  return within(screen.getByRole('list', { name: 'Categories' }))
    .getAllByRole('listitem')
    .map((row) => row.getAttribute('data-name') ?? '')
}

async function row(name: string): Promise<HTMLElement> {
  const text = await screen.findByText(name, { selector: 'p' })
  const item = text.closest('li')
  if (item === null) throw new Error(`No row for ${name}`)
  return item
}

beforeEach(() => {
  vi.clearAllMocks()
  service.categories.mockResolvedValue(LIST)
  service.reorderCategories.mockImplementation(async (items) =>
    LIST.map((entry) => ({ ...entry, ...items.find((item) => item.id === entry.id) })),
  )
})

describe('categories page', () => {
  it('shows the tree with children under their parent', async () => {
    render(<CategoriesPage />)
    await row('Dogs')
    expect(rowNames()).toEqual(['Dogs', 'Dog food', 'Cats', 'Fish'])
    expect(within(await row('Cats')).getByText(/3 products/)).toBeInTheDocument()
    expect(within(await row('Fish')).getByText('Hidden')).toBeInTheDocument()
  })

  it('saves a drag into another category', async () => {
    render(<CategoriesPage />)
    dragTo(await row('Cats'), await row('Dogs'), 'inside')
    await waitFor(() =>
      expect(service.reorderCategories).toHaveBeenCalledWith([{ id: 'cats', parentId: 'dogs', sortOrder: 1 }]),
    )
    expect(rowNames()).toEqual(['Dogs', 'Dog food', 'Cats', 'Fish'])
  })

  it('does not save a drag into its own child', async () => {
    render(<CategoriesPage />)
    dragTo(await row('Dogs'), await row('Dog food'), 'inside')
    expect(service.reorderCategories).not.toHaveBeenCalled()
  })

  it('puts the order back when saving it fails', async () => {
    service.reorderCategories.mockRejectedValue(apiError(500, ''))
    render(<CategoriesPage />)
    await userEvent.click(await screen.findByRole('button', { name: 'Move Cats up' }))
    await waitFor(() => expect(toast.error).toHaveBeenCalled())
    expect(rowNames()).toEqual(['Dogs', 'Dog food', 'Cats', 'Fish'])
  })

  it('moves with the keyboard buttons', async () => {
    render(<CategoriesPage />)
    await userEvent.click(await screen.findByRole('button', { name: 'Move Cats up' }))
    await waitFor(() => expect(rowNames()).toEqual(['Cats', 'Dogs', 'Dog food', 'Fish']))
    expect(service.reorderCategories).toHaveBeenCalledWith([
      { id: 'dogs', parentId: null, sortOrder: 1 },
      { id: 'cats', parentId: null, sortOrder: 0 },
    ])
  })

  it('refuses to delete a category with products or children without calling the API', async () => {
    render(<CategoriesPage />)
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Cats' }))
    expect(toast.error).toHaveBeenLastCalledWith('Cats has 3 products. Move them to another category first.')
    await userEvent.click(screen.getByRole('button', { name: 'Delete Dogs' }))
    expect(toast.error).toHaveBeenLastCalledWith('Dogs has subcategories. Move or delete them first.')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(service.removeCategory).not.toHaveBeenCalled()
  })

  it('deletes an empty category after confirmation', async () => {
    service.removeCategory.mockResolvedValue(undefined)
    render(<CategoriesPage />)
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Fish' }))
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(rowNames()).toEqual(['Dogs', 'Dog food', 'Cats']))
    expect(service.removeCategory).toHaveBeenCalledWith('fish')
  })

  it('explains when the API finds products added in the meantime', async () => {
    service.removeCategory.mockRejectedValue(apiError(409, 'Category has products'))
    render(<CategoriesPage />)
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Fish' }))
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Delete' }))
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('This category has products. Move them to another category first.'),
    )
    expect(rowNames()).toContain('Fish')
  })

  it('adds a subcategory at the end of its parent', async () => {
    service.createCategory.mockResolvedValue(category('toys', 'Dog toys', 'dogs', 1))
    render(<CategoriesPage />)
    await userEvent.click(await screen.findByRole('button', { name: 'Add a subcategory to Dogs' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByLabelText('Parent category')).toHaveValue('dogs')
    await userEvent.type(within(dialog).getByLabelText('Azerbaijani'), 'Dog toys')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(rowNames()).toEqual(['Dogs', 'Dog food', 'Dog toys', 'Cats', 'Fish']))
    expect(service.createCategory).toHaveBeenCalledWith(expect.objectContaining({ parentId: 'dogs', sortOrder: 1 }))
  })

  it('does not offer a category or its children as its own parent', async () => {
    render(<CategoriesPage />)
    await userEvent.click(await screen.findByRole('button', { name: 'Edit Dogs' }))
    const options = within(await screen.findByLabelText('Parent category')).getAllByRole('option')
    expect(options.map((option) => option.textContent)).toEqual(['Top level', 'Cats', 'Fish'])
  })

  it('puts a taken slug on its field', async () => {
    service.updateCategory.mockRejectedValue(apiError(409, 'Slug already in use'))
    render(<CategoriesPage />)
    await userEvent.click(await screen.findByRole('button', { name: 'Edit Cats' }))
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Save' }))
    expect(await screen.findByText('This slug is already used')).toBeInTheDocument()
  })

  it('searches with ancestors and locks reordering while filtered', async () => {
    render(<CategoriesPage />)
    await row('Dogs')
    await userEvent.type(screen.getByLabelText('Search categories'), 'food')
    expect(rowNames()).toEqual(['Dogs', 'Dog food'])
    expect(screen.queryByRole('button', { name: 'Move Dogs down' })).not.toBeInTheDocument()
    dragTo(await row('Dog food'), await row('Dogs'), 'before')
    expect(service.reorderCategories).not.toHaveBeenCalled()
  })

  it('collapses a branch', async () => {
    render(<CategoriesPage />)
    await userEvent.click(await screen.findByRole('button', { name: 'Collapse Dogs' }))
    expect(rowNames()).toEqual(['Dogs', 'Cats', 'Fish'])
  })

  it('offers a retry when loading fails', async () => {
    service.categories.mockRejectedValueOnce(apiError(500, ''))
    render(<CategoriesPage />)
    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }))
    expect(await row('Dogs')).toBeInTheDocument()
  })
})
