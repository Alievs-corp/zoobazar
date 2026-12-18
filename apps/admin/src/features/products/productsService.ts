import apiClient from '@/services/apiClient'
import { ADMIN } from '@/services/endpoints'
import { withMockFallback } from '@/services/mockFallback'
import { mockBrands, mockCategories, mockProduct, mockProductsPage } from '@/mocks/products'
import type { Page, PageQuery } from '@/types/api'
import type { Brand, Category, Product, ProductInput, ProductStatus } from '@/types/catalog'

export interface ProductListQuery extends PageQuery {
  status?: ProductStatus | ''
  categoryId?: string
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
      async () => (await apiClient.get<Product>(ADMIN.products.detail(id))).data,
      () => mockProduct(id),
    )
  },
  async create(input: ProductInput): Promise<Product> {
    return (await apiClient.post<Product>(ADMIN.products.list, input)).data
  },
  async update(id: string, input: ProductInput): Promise<Product> {
    return (await apiClient.put<Product>(ADMIN.products.detail(id), input)).data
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
}
