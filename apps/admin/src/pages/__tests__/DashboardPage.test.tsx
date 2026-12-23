import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import DashboardPage from '../DashboardPage'

describe('DashboardPage', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_USE_MOCKS', 'true')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('renders stat cards, low stock and recent orders from mock data', async () => {
    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    )
    expect(await screen.findByText('48 215.40 AZN')).toBeInTheDocument()
    expect(screen.getByText('1,284')).toBeInTheDocument()
    expect(await screen.findByText('RC-MA-15')).toBeInTheDocument()
    expect(await screen.findAllByText(/^ZB-/)).toHaveLength(6)
  })
})
