import { screen } from '@testing-library/react'
import { Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { ProtectedRoute } from '../routes/ProtectedRoute'
import { createMockAuthValue, renderWithProviders } from './testUtils'

describe('ProtectedRoute', () => {
  it('redirects unauthenticated users to /login', () => {
    renderWithProviders(
      <Routes>
        <Route path="/login" element={<div>Login Screen</div>} />
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<div>Private Dashboard</div>} />
        </Route>
      </Routes>,
      { route: '/dashboard', authValue: createMockAuthValue({ isAuthenticated: false }) },
    )

    expect(screen.getByText('Login Screen')).toBeInTheDocument()
    expect(screen.queryByText('Private Dashboard')).not.toBeInTheDocument()
  })

  it('renders protected content when authenticated', () => {
    renderWithProviders(
      <Routes>
        <Route path="/login" element={<div>Login Screen</div>} />
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<div>Private Dashboard</div>} />
        </Route>
      </Routes>,
      {
        route: '/dashboard',
        authValue: createMockAuthValue({
          isAuthenticated: true,
          user: {
            id: 1,
            first_name: 'Ada',
            last_name: 'Lovelace',
            full_name: 'Ada Lovelace',
            email: 'ada@example.com',
            active: true,
            super_admin: false,
            created_at: '',
            updated_at: '',
          },
        }),
      },
    )

    expect(screen.getByText('Private Dashboard')).toBeInTheDocument()
  })
})
