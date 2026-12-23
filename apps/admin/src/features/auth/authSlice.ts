import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { AuthSession, AuthUser } from '@/types/api'
import { clearSession, readSession, writeSession } from '@/services/tokenStorage'

export interface AuthState {
  user: AuthUser | null
  accessToken: string | null
  refreshToken: string | null
}

function initialState(): AuthState {
  const stored = readSession()
  return {
    user: stored?.user ?? null,
    accessToken: stored?.accessToken ?? null,
    refreshToken: stored?.refreshToken ?? null,
  }
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    signedIn(state, action: PayloadAction<AuthSession>) {
      state.user = action.payload.user
      state.accessToken = action.payload.accessToken
      state.refreshToken = action.payload.refreshToken
      writeSession(action.payload)
    },
    tokensRefreshed(state, action: PayloadAction<AuthSession>) {
      state.accessToken = action.payload.accessToken
      state.refreshToken = action.payload.refreshToken
    },
    signedOut(state) {
      state.user = null
      state.accessToken = null
      state.refreshToken = null
      clearSession()
    },
  },
})

export const { signedIn, tokensRefreshed, signedOut } = authSlice.actions
export default authSlice.reducer
