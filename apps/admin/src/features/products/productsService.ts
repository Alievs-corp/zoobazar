import apiClient from '@/services/apiClient'
import { ADMIN } from '@/services/endpoints'
import { mocksForced, withMockFallback } from '@/services/mockFallback'
import { mockBrands, mockCategories, mockImportReport, mockProduct, mockProductsPage, mockVendors } from '@/mocks/products'
import type { Page, PageQuery } from '@/types/api'
import type { Brand, Category, Product, ProductInput, ProductStatus, VendorOption } from '@/types/catalog'
import { fromApiProduct, toApiProduct, toApiVariant, type ApiProductDetail } from './productApi'
import { planVariantSync } from './productForm'
import type { ImportReport } from './productImport'

export interface ProductListQuery extends PageQuery {
  status?: ProductStatus | ''
  categoryId?: string
}

export interface ImportOptions {
  dryRun: boolean
  vendorId: string | null
}

function vendorRows(data: unknown): VendorOption[] {
  const rows = typeof data === 'object' && data !== null && 'content' in data ? (data as { content: unknown }).content : data
  if (!Array.isArray(rows)) return []
  return rows.flatMap((row: unknown) => {
    if (typeof row !== 'object' || row === null) return []
    const { id, name } = row as { id?: unknown; name?: unknown }
    return typeof id === 'string' && typeof name === 'string' ? [{ id, name }] : []
  })
}

export const productsService = {
  list(query: ProductListQuery): Promise<Page<Product>> {
    return withMockFallback(
      async () => (await apiClient.get<Page<Product>>(ADMIN.products.list, { params: query })).data,
      () => mockProductsPage(query),
    )
  },
  get(id: string): Promise<Product> {
    return withMockFallback(
      async () => fromApiProduct((await apiClient.get<ApiProductDetail>(ADMIN.products.detail(id))).data),
      () => mockProduct(id),
    )
  },
  async create(input: ProductInput): Promise<Product> {
    return fromApiProduct((await apiClient.post<ApiProductDetail>(ADMIN.products.list, toApiProduct(input))).data)
  },
  async update(id: string, input: ProductInput, previous: Product): Promise<Product> {
    await apiClient.put(ADMIN.products.detail(id), toApiProduct(input))
    const plan = planVariantSync(previous.variants, input.variants)
    for (const variant of plan.create) {
      await apiClient.post(ADMIN.products.variants(id), toApiVariant(variant))
    }
    for (const variant of plan.update) {
      if (variant.id !== null) await apiClient.put(ADMIN.products.variant(id, variant.id), toApiVariant(variant))
    }
    for (const variantId of plan.remove) {
      await apiClient.delete(ADMIN.products.variant(id, variantId))
    }
    return fromApiProduct((await apiClient.get<ApiProductDetail>(ADMIN.products.detail(id))).data)
  },
  async remove(id: string): Promise<void> {
    await apiClient.delete(ADMIN.products.detail(id))
  },
  categories(): Promise<Category[]> {
    return withMockFallback(
      async () => (await apiClient.get<Category[]>(ADMIN.categories.list)).data,
      mockCategories,
    )
  },
  brands(): Promise<Brand[]> {
    return withMockFallback(async () => (await apiClient.get<Brand[]>(ADMIN.brands.list)).data, mockBrands)
  },
  vendors(): Promise<VendorOption[]> {
    return withMockFallback(async () => vendorRows((await apiClient.get<unknown>(ADMIN.vendors.list)).data), mockVendors)
  },
  async importCsv(file: File, options: ImportOptions): Promise<ImportReport> {
    if (mocksForced()) return mockImportReport(await file.text(), options.dryRun)
    const body = new FormData()
    body.append('file', file)
    const params = { dryRun: options.dryRun, ...(options.vendorId === null ? {} : { vendorId: options.vendorId }) }
    const headers = { 'Content-Type': 'multipart/form-data' }
    return (await apiClient.post<ImportReport>(ADMIN.products.import, body, { params, headers, timeout: 60000 })).data
  },
}
