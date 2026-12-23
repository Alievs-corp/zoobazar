import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router-dom'
import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios'
import { mockBrands, mockCategories, mockProduct } from '@/mocks/products'
import { renderWithRole } from '@/test/renderWithRole'
import ProductFormPage from '../ProductFormPage'
import { productsService } from '../productsService'

vi.mock('../productsService', () => ({
  productsService: { get: vi.fn(), create: vi.fn(), update: vi.fn(), categories: vi.fn(), brands: vi.fn(), vendors: vi.fn() },
}))

const service = vi.mocked(productsService)
const PRODUCT_ID = '00000000-0000-4000-8000-000000000501'

function apiError(status: number, message: string, data: unknown): AxiosError {
  const response: AxiosResponse = { status, statusText: '', data: { success: false, message, data }, headers: {}, config: { headers: new AxiosHeaders() } }
  return new AxiosError(message, 'ERR_BAD_REQUEST', undefined, undefined, response)
}

function renderEdit() {
  return renderWithRole(
    <Routes>
      <Route path="/products/:id" element={<ProductFormPage />} />
    </Routes>,
    'ADMIN',
    `/products/${PRODUCT_ID}`,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  service.categories.mockResolvedValue(mockCategories())
  service.brands.mockResolvedValue(mockBrands())
  service.vendors.mockResolvedValue([{ id: 'v1', name: 'Pet Planet' }])
  service.get.mockResolvedValue(mockProduct(PRODUCT_ID))
})

describe('product form server errors', () => {
  it('asks staff to pick a vendor before creating a product', async () => {
    const user = userEvent.setup()
    renderWithRole(<ProductFormPage />, 'ADMIN')
    expect(await screen.findByLabelText(/Vendor/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByText('Select a vendor')).toBeInTheDocument()
    expect(service.create).not.toHaveBeenCalled()
  })

  it('shows field errors from the API next to their fields', async () => {
    const user = userEvent.setup()
    service.update.mockRejectedValue(apiError(400, 'Validation failed', { 'name.ru': 'size must be between 0 and 255', slug: 'must not be blank' }))
    renderEdit()
    await user.click(await screen.findByRole('button', { name: 'Save' }))

    await waitFor(() => expect(service.update).toHaveBeenCalled())
    expect(await screen.findByText('This text is too long')).toBeInTheDocument()
    expect(screen.getByText('This field is required')).toBeInTheDocument()
    expect(service.update.mock.calls[0]?.[2]).toMatchObject({ id: PRODUCT_ID })
  })

  it('puts a taken slug on the slug field', async () => {
    const user = userEvent.setup()
    service.update.mockRejectedValue(apiError(409, 'Slug already in use', null))
    renderEdit()
    await user.click(await screen.findByRole('button', { name: 'Save' }))
    expect(await screen.findByText('This slug is already used by another product')).toBeInTheDocument()
  })

  it('does not offer a vendor choice to vendors', async () => {
    renderWithRole(<ProductFormPage />, 'VENDOR')
    expect(await screen.findByRole('button', { name: 'Save' })).toBeInTheDocument()
    expect(screen.queryByLabelText(/Vendor/)).not.toBeInTheDocument()
    expect(service.vendors).not.toHaveBeenCalled()
  })
})
