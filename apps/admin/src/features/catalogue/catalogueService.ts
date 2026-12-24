import apiClient from '@/services/apiClient'
import { ADMIN } from '@/services/endpoints'
import { withMockFallback } from '@/services/mockFallback'
import { mockBrands, mockCategories } from '@/mocks/products'
import type { Brand, BrandInput, Category, CategoryInput, CategoryPosition } from '@/types/catalog'
import { fromApiCategory, type ApiCategory } from './catalogueApi'

export const catalogueService = {
  categories(): Promise<Category[]> {
    return withMockFallback(
      async () => (await apiClient.get<ApiCategory[]>(ADMIN.categories.list)).data.map(fromApiCategory),
      mockCategories,
    )
  },
  async createCategory(input: CategoryInput): Promise<Category> {
    return fromApiCategory((await apiClient.post<ApiCategory>(ADMIN.categories.list, input)).data)
  },
  async updateCategory(id: string, input: CategoryInput): Promise<Category> {
    return fromApiCategory((await apiClient.put<ApiCategory>(ADMIN.categories.detail(id), input)).data)
  },
  async removeCategory(id: string): Promise<void> {
    await apiClient.delete(ADMIN.categories.detail(id))
  },
  async reorderCategories(items: CategoryPosition[]): Promise<Category[]> {
    return (await apiClient.put<ApiCategory[]>(ADMIN.categories.order, { items })).data.map(fromApiCategory)
  },
  brands(): Promise<Brand[]> {
    return withMockFallback(async () => (await apiClient.get<Brand[]>(ADMIN.brands.list)).data, mockBrands)
  },
  async createBrand(input: BrandInput): Promise<Brand> {
    return (await apiClient.post<Brand>(ADMIN.brands.list, input)).data
  },
  async updateBrand(id: string, input: BrandInput): Promise<Brand> {
    return (await apiClient.put<Brand>(ADMIN.brands.detail(id), input)).data
  },
  async removeBrand(id: string): Promise<void> {
    await apiClient.delete(ADMIN.brands.detail(id))
  },
  async reorderBrands(ids: string[]): Promise<Brand[]> {
    return (await apiClient.put<Brand[]>(ADMIN.brands.order, { ids })).data
  },
}
