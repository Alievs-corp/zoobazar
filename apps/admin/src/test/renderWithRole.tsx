import type { ReactElement } from 'react'
import { render } from '@testing-library/react'
import { Provider } from 'react-redux'
import { MemoryRouter } from 'react-router-dom'
import { configureStore } from '@reduxjs/toolkit'
import authReducer, { type AuthState } from '@/features/auth/authSlice'
import uiReducer from '@/store/uiSlice'
import type { Role } from '@/utils/permissions'

export function renderWithRole(ui: ReactElement, role: Role, path = '/') {
  const auth: AuthState = {
    user: { id: '1', name: 'Test User', phone: null, email: null, role, vendorId: null },
    accessToken: 'token',
    refreshToken: 'refresh',
  }
  const store = configureStore({
    reducer: { auth: authReducer, ui: uiReducer },
    preloadedState: { auth, ui: { sidebarCollapsed: false, mobileNavOpen: false } },
  })
  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>
    </Provider>,
  )
}
