import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithRole } from '@/test/renderWithRole'
import ProductImportPage from '../ProductImportPage'
import { productsService } from '../productsService'
import type { ImportReport } from '../productImport'

vi.mock('../productsService', () => ({
  productsService: { vendors: vi.fn(), importCsv: vi.fn() },
}))

const service = vi.mocked(productsService)
const VENDOR = { id: 'v1', name: 'Pet Planet' }

function report(overrides: Partial<ImportReport>): ImportReport {
  return { dryRun: true, imported: false, rows: 3, products: 2, variants: 3, errors: [], ...overrides }
}

function csv(): File {
  return new File(['slug,name_az\nkibble,Yem\n'], 'products.csv', { type: 'text/csv' })
}

beforeEach(() => {
  vi.clearAllMocks()
  service.vendors.mockResolvedValue([VENDOR])
})

describe('product import', () => {
  it('lists every problem by row and column and keeps import disabled', async () => {
    const user = userEvent.setup()
    service.importCsv.mockResolvedValue(
      report({
        products: 0,
        errors: [
          { row: 0, column: null, code: 'VENDOR_REQUIRED', message: 'Choose the vendor' },
          { row: 3, column: 'price', code: 'INVALID', message: 'price must be a number like 12.50' },
          { row: 4, column: 'sku', code: 'BRAND_NEW_CODE', message: 'Something new' },
        ],
      }),
    )
    renderWithRole(<ProductImportPage />, 'ADMIN')
    await user.selectOptions(await screen.findByLabelText(/Vendor/), 'v1')
    await user.upload(screen.getByLabelText('File'), csv())
    await user.click(screen.getByRole('button', { name: 'Check file' }))

    expect(service.importCsv).toHaveBeenCalledWith(expect.any(File), { dryRun: true, vendorId: 'v1' })
    expect(await screen.findByText(/3 problems found/)).toBeInTheDocument()
    const rows = within(screen.getByRole('table', { name: 'Errors by row' })).getAllByRole('row').slice(1)
    expect(rows.map((row) => row.textContent)).toEqual([
      'FileVendor requiredChoose the vendor',
      '3priceNot validprice must be a number like 12.50',
      '4skuProblemSomething new',
    ])
    expect(screen.getByRole('button', { name: 'Import' })).toBeDisabled()
  })

  it('imports only after a clean check', async () => {
    const user = userEvent.setup()
    service.importCsv.mockResolvedValueOnce(report({})).mockResolvedValueOnce(report({ dryRun: false, imported: true }))
    renderWithRole(<ProductImportPage />, 'ADMIN')
    await user.selectOptions(await screen.findByLabelText(/Vendor/), 'v1')
    await user.upload(screen.getByLabelText('File'), csv())
    expect(screen.getByRole('button', { name: 'Import' })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Check file' }))
    expect(await screen.findByText(/The file is valid: 2 products with 3 variants from 3 rows/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Import' }))

    await waitFor(() => expect(service.importCsv).toHaveBeenLastCalledWith(expect.any(File), { dryRun: false, vendorId: 'v1' }))
    expect(await screen.findByText('Imported 2 products with 3 variants.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to products' })).toBeInTheDocument()
  })

  it('asks staff for a vendor before sending the file', async () => {
    const user = userEvent.setup()
    renderWithRole(<ProductImportPage />, 'STAFF')
    await screen.findByRole('option', { name: 'Pet Planet' })
    await user.upload(screen.getByLabelText('File'), csv())
    await user.click(screen.getByRole('button', { name: 'Check file' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Select the vendor the products belong to')
    expect(service.importCsv).not.toHaveBeenCalled()
  })

  it('lets vendors import into their own shop without choosing one', async () => {
    const user = userEvent.setup()
    service.importCsv.mockResolvedValue(report({}))
    renderWithRole(<ProductImportPage />, 'VENDOR')
    expect(screen.queryByLabelText(/Vendor/)).not.toBeInTheDocument()
    await user.upload(screen.getByLabelText('File'), csv())
    await user.click(screen.getByRole('button', { name: 'Check file' }))
    expect(service.importCsv).toHaveBeenCalledWith(expect.any(File), { dryRun: true, vendorId: null })
    expect(service.vendors).not.toHaveBeenCalled()
  })

  it('refuses files over the size limit before uploading', async () => {
    const user = userEvent.setup()
    renderWithRole(<ProductImportPage />, 'VENDOR')
    const big = new File([new Uint8Array(1024 * 1024 + 1)], 'big.csv', { type: 'text/csv' })
    await user.upload(screen.getByLabelText('File'), big)
    expect(screen.getByRole('alert')).toHaveTextContent('The file is larger than 1 MB')
    expect(screen.getByRole('button', { name: 'Check file' })).toBeDisabled()
  })
})
