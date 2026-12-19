import type { Uuid } from './api'

export const CONTENT_TYPES = ['HERO', 'SHELF', 'MARQUEE', 'ANNOUNCEMENT', 'FOOTER', 'PAGE'] as const
export type ContentType = (typeof CONTENT_TYPES)[number]

export const SHELF_SORTS = ['newest', 'popular', 'rating', 'price_asc', 'price_desc'] as const
export type ShelfSort = (typeof SHELF_SORTS)[number]

export const SHELF_DEFAULT_SIZE = 10
export const SHELF_MAX_SIZE = 20

export type ContentPayload = Record<string, unknown>

export interface ContentBlock {
  id: Uuid
  key: string
  type: ContentType
  payload: ContentPayload
  sortOrder: number
  active: boolean
  startsAt: string | null
  endsAt: string | null
  createdAt?: string
  updatedAt?: string
}

export interface ContentBlockInput {
  key?: string
  type: ContentType
  payload: ContentPayload
  sortOrder?: number
  active: boolean
  startsAt: string | null
  endsAt: string | null
}
