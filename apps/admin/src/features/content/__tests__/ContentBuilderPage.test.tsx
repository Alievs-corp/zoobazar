import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { mockContentBlocks } from '@/mocks/content'
import type { ContentBlock, ContentBlockInput } from '@/types/content'
import ContentBuilderPage from '../ContentBuilderPage'
import { contentService } from '../contentService'

vi.mock('../contentService', () => ({
  contentService: {
    list: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    reorder: vi.fn(),
  },
}))

const service = vi.mocked(contentService)

function saved(id: string, input: ContentBlockInput): ContentBlock {
  return { id, key: input.key ?? 'generated', sortOrder: input.sortOrder ?? 9, ...input }
}

beforeEach(() => {
  vi.clearAllMocks()
  service.list.mockResolvedValue(mockContentBlocks())
  service.update.mockImplementation(async (id, input) => saved(id, input))
  service.create.mockImplementation(async (input) => saved('new-id', input))
  service.reorder.mockImplementation(async (type, ids) =>
    ids.map((id, index) => ({ ...mockContentBlocks().find((block) => block.id === id)!, type, sortOrder: index })),
  )
})

function preview() {
  return screen.getByLabelText('App preview')
}

describe('content builder', () => {
  it('lists the home blocks by type with their state and shows them in the preview', async () => {
    render(<ContentBuilderPage scope="home" />)
    const shelves = await screen.findByRole('list', { name: 'Product shelves' })
    expect(within(shelves).getAllByRole('listitem')).toHaveLength(3)
    expect(within(shelves).getByText('Off')).toBeInTheDocument()
    expect(within(preview()).getByText('New arrivals')).toBeInTheDocument()
    expect(within(preview()).queryByText('Fish')).not.toBeInTheDocument()
    expect(within(preview()).getByText('FREE DELIVERY')).toBeInTheDocument()
  })

  it('switches the preview language', async () => {
    const user = userEvent.setup()
    render(<ContentBuilderPage scope="home" />)
    await screen.findByRole('list', { name: 'Hero slides' })
    await user.click(screen.getByRole('button', { name: 'RU' }))
    expect(within(preview()).getByText('Натуральный корм')).toBeInTheDocument()
    expect(within(preview()).queryByText('Natural food')).not.toBeInTheDocument()
  })

  it('moves a shelf up and saves the whole order of its type', async () => {
    const user = userEvent.setup()
    render(<ContentBuilderPage scope="home" />)
    await screen.findByRole('list', { name: 'Product shelves' })
    await user.click(screen.getByRole('button', { name: 'Move For cats up' }))
    const [, , shelf1, shelf2, shelf3] = mockContentBlocks()
    expect(service.reorder).toHaveBeenCalledWith('SHELF', [shelf2!.id, shelf1!.id, shelf3!.id])
    await waitFor(() => {
      const titles = within(preview()).getAllByText(/New arrivals|For cats/).map((node) => node.textContent)
      expect(titles).toEqual(['For cats', 'New arrivals'])
    })
  })

  it('enables a block without changing anything else about it', async () => {
    const user = userEvent.setup()
    render(<ContentBuilderPage scope="home" />)
    await screen.findByRole('list', { name: 'Product shelves' })
    await user.click(screen.getByRole('checkbox', { name: 'Show Fish in the app' }))
    const fish = mockContentBlocks()[4]!
    expect(service.update).toHaveBeenCalledWith(fish.id, {
      key: fish.key,
      type: 'SHELF',
      payload: fish.payload,
      sortOrder: fish.sortOrder,
      active: true,
      startsAt: null,
      endsAt: null,
    })
    expect(await within(preview()).findByText('Fish')).toBeInTheDocument()
  })

  it('previews an edit live and saves it', async () => {
    const user = userEvent.setup()
    render(<ContentBuilderPage scope="announcement" />)
    await screen.findByRole('list', { name: 'Announcements' })
    await user.click(screen.getByRole('button', { name: 'Edit' }))
    const english = screen.getByRole('group', { name: /Message/ })
    const field = within(english).getByLabelText('English')
    await user.clear(field)
    await user.type(field, 'Winter sale')
    expect(within(preview()).getByText('Winter sale')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(service.update).toHaveBeenCalledTimes(1))
    const [, input] = service.update.mock.calls[0]!
    expect(input.payload).toEqual({
      message: { az: '50 AZN-dən yuxarı sifarişlərə pulsuz çatdırılma', en: 'Winter sale', ru: 'Бесплатная доставка от 50 AZN' },
    })
    expect(await screen.findByRole('list', { name: 'Announcements' })).toBeInTheDocument()
  })

  it('validates before saving and does not call the API', async () => {
    const user = userEvent.setup()
    render(<ContentBuilderPage scope="pages" />)
    await screen.findByRole('list', { name: 'Pages' })
    await user.click(screen.getByRole('button', { name: 'Add page' }))
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect((await screen.findAllByText('This field is required')).length).toBeGreaterThan(0)
    expect(service.create).not.toHaveBeenCalled()
  })
})
