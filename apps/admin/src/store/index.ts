import { configureStore } from '@reduxjs/toolkit'
import { useDispatch, useSelector } from 'react-redux'
import authReducer, { signedOut, tokensRefreshed } from '@/features/auth/authSlice'
import uiReducer from './uiSlice'
import { onSessionExpired, onSessionRefreshed } from '@/services/apiClient'

export const store = configureStore({
  reducer: {
    auth: authReducer,
    ui: uiReducer,
  },
})

onSessionRefreshed((session) => store.dispatch(tokensRefreshed(session)))
onSessionExpired(() => store.dispatch(signedOut()))

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch

export const useAppDispatch = useDispatch.withTypes<AppDispatch>()
export const useAppSelector = useSelector.withTypes<RootState>()
