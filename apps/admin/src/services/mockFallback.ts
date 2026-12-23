import { isNetworkError } from './apiClient'

export function mocksForced(): boolean {
  return import.meta.env.VITE_USE_MOCKS === 'true'
}

export async function withMockFallback<T>(request: () => Promise<T>, mock: () => T): Promise<T> {
  if (mocksForced()) return mock()
  try {
    return await request()
  } catch (error) {
    if (isNetworkError(error)) return mock()
    throw error
  }
}
