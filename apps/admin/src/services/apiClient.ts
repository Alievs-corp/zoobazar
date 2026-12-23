import axios, { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import type { ApiResponse, AuthSession } from '@/types/api'
import { AUTH } from './endpoints'
import { clearSession, readSession, writeSession } from './tokenStorage'

export const API_BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080/api/v1'

export function isApiEnvelope(body: unknown): body is ApiResponse<unknown> {
  return (
    typeof body === 'object' &&
    body !== null &&
    'success' in body &&
    'data' in body &&
    typeof (body as { success: unknown }).success === 'boolean'
  )
}

export function unwrapEnvelope(response: AxiosResponse): AxiosResponse {
  if (isApiEnvelope(response.data)) {
    response.data = response.data.data
  }
  return response
}

type SessionListener = (session: AuthSession) => void
type ExpiredListener = () => void

let sessionListener: SessionListener | null = null
let expiredListener: ExpiredListener | null = null

export function onSessionRefreshed(listener: SessionListener | null): void {
  sessionListener = listener
}

export function onSessionExpired(listener: ExpiredListener | null): void {
  expiredListener = listener
}

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

const bareClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const session = readSession()
  if (session) {
    config.headers.Authorization = `Bearer ${session.accessToken}`
  }
  return config
})

let refreshInFlight: Promise<AuthSession | null> | null = null

async function refreshSession(): Promise<AuthSession | null> {
  const current = readSession()
  if (!current) return null
  try {
    const response = await bareClient.post<ApiResponse<{ accessToken: string; refreshToken: string }>>(
      AUTH.refresh,
      { refreshToken: current.refreshToken },
    )
    const tokens = response.data.data
    const next: AuthSession = { ...current, accessToken: tokens.accessToken, refreshToken: tokens.refreshToken }
    writeSession(next)
    sessionListener?.(next)
    return next
  } catch {
    return null
  }
}

interface RetriableConfig extends InternalAxiosRequestConfig {
  retried?: boolean
}

function isAuthRequest(url: string | undefined): boolean {
  if (!url) return false
  return url.includes('/auth/')
}

apiClient.interceptors.response.use(
  (response) => unwrapEnvelope(response),
  async (error: AxiosError) => {
    const config = error.config as RetriableConfig | undefined
    if (error.response?.status === 401 && config && !config.retried && !isAuthRequest(config.url)) {
      config.retried = true
      refreshInFlight ??= refreshSession().finally(() => {
        refreshInFlight = null
      })
      const next = await refreshInFlight
      if (next) {
        config.headers.Authorization = `Bearer ${next.accessToken}`
        return apiClient.request(config)
      }
      clearSession()
      expiredListener?.()
    }
    return Promise.reject(error)
  },
)

export function extractErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const body: unknown = error.response?.data
    if (typeof body === 'object' && body !== null && 'message' in body) {
      const message = (body as { message: unknown }).message
      if (typeof message === 'string' && message.length > 0) return message
    }
  }
  return fallback
}

export function isNetworkError(error: unknown): boolean {
  return axios.isAxiosError(error) && !error.response
}

export default apiClient
