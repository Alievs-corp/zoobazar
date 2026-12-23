import apiClient from '@/services/apiClient'
import { ADMIN } from '@/services/endpoints'
import { withMockFallback } from '@/services/mockFallback'
import { mockContentBlocks } from '@/mocks/content'
import type { ContentBlock, ContentBlockInput, ContentType } from '@/types/content'

export const contentService = {
  list(): Promise<ContentBlock[]> {
    return withMockFallback(
      async () => (await apiClient.get<ContentBlock[]>(ADMIN.content.blocks)).data,
      mockContentBlocks,
    )
  },
  async create(input: ContentBlockInput): Promise<ContentBlock> {
    return (await apiClient.post<ContentBlock>(ADMIN.content.blocks, input)).data
  },
  async update(id: string, input: ContentBlockInput): Promise<ContentBlock> {
    return (await apiClient.put<ContentBlock>(ADMIN.content.block(id), input)).data
  },
  async remove(id: string): Promise<void> {
    await apiClient.delete(ADMIN.content.block(id))
  },
  async reorder(type: ContentType, ids: string[]): Promise<ContentBlock[]> {
    return (await apiClient.put<ContentBlock[]>(ADMIN.content.order, { type, ids })).data
  },
}
