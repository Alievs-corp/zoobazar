import type { Money } from '@/utils/money'
import type { Role } from '@/utils/permissions'

export interface ApiResponse<T> {
  success: boolean
  message: string
  data: T
}

export interface Page<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export interface PageQuery {
  page: number
  size: number
  sort?: string
  q?: string
}

export type Uuid = string

export interface LocalizedText {
  az: string
  en: string
  ru: string
}

export type { Money, Role }

export interface AuthUser {
  id: Uuid
  name: string
  phone: string | null
  email: string | null
  role: Role
  vendorId: Uuid | null
}

export interface AuthSession {
  accessToken: string
  refreshToken: string
  user: AuthUser
}

export interface MediaAsset {
  id: Uuid
  url: string
}
