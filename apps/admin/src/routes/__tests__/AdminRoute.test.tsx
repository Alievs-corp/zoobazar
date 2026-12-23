import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Provider } from 'react-redux'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { configureStore } from '@reduxjs/toolkit'
import authReducer, { type AuthState } from '@/features/auth/authSlice'
import uiReducer from '@/store/uiSlice'
import AdminRoute from '../AdminRoute'
import type { Role } from '@/utils/permissions'
import type { Section } from '@/utils/permissions'

function renderGuard(role: Role | null, section: Section) {
  const auth: AuthState = {
    user: role ? { id: '1', name: 'Test User', phone: null, email: null, role, vendorId: null } : null,
    accessToken: role ? 'token' : null,
    refreshToken: role ? 'refresh' : null,
  }
  const store = configureStore({ reducer: { auth: authReducer, ui: uiReducer }, preloadedState: { auth, ui: { sidebarCollapsed: false, mobileNavOpen: false } } })
  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/protected']}>
        <Routes>
          <Route
            path="/protected"
            element={
              <AdminRoute section={section}>
                <p>secret</p>
              </AdminRoute>
            }
          />
          <Route path="/login" element={<p>login page</p>} />
          <Route path="/orders" element={<p>orders page</p>} />
          <Route path="/" element={<p>home page</p>} />
        </Routes>
      </MemoryRouter>
    </Provider>,
  )
}

describe('AdminRoute', () => {
  it('redirects anonymous users to login', () => {
    renderGuard(null, 'dashboard')
    expect(screen.getByText('login page')).toBeInTheDocument()
  })

  it('redirects shoppers to login', () => {
    renderGuard('USER', 'dashboard')
    expect(screen.getByText('login page')).toBeInTheDocument()
  })

  it('renders the page for an allowed role', () => {
    renderGuard('ADMIN', 'settings')
    expect(screen.getByText('secret')).toBeInTheDocument()
  })

  it('sends a vendor away from a forbidden section to orders', () => {
    renderGuard('VENDOR', 'customers')
    expect(screen.getByText('orders page')).toBeInTheDocument()
  })

  it('sends staff away from settings to home', () => {
    renderGuard('STAFF', 'settings')
    expect(screen.getByText('home page')).toBeInTheDocument()
  })
})
