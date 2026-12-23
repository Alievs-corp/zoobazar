import apiClient from '@/services/apiClient'
import { ADMIN } from '@/services/endpoints'
import type { MediaAsset } from '@/types/api'

export const mediaService = {
  async upload(file: File): Promise<MediaAsset> {
    const form = new FormData()
    form.append('file', file)
    const response = await apiClient.post<MediaAsset>(ADMIN.media, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000,
    })
    return response.data
  },
}
