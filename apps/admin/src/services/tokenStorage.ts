import type { AuthSession, AuthUser } from '@/types/api'

export const SESSION_KEY = 'zoobazar_admin_session'

export interface StoredSession {
  accessToken: string
  refreshToken: string
  user: AuthUser
}

export function readSession(): StoredSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'accessToken' in parsed &&
      'refreshToken' in parsed &&
      'user' in parsed
    ) {
      return parsed as StoredSession
    }
    return null
  } catch {
    return null
  }
}

export function writeSession(session: AuthSession): void {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  } catch {
    return
  }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(SESSION_KEY)
  } catch {
    return
  }
}
