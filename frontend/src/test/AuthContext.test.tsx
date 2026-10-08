import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../features/authentication/AuthContext'
import { useAuth } from '../hooks/useAuth'
import { authService } from '../services/auth/authService'
import * as apiClientModule from '../services/api/client'

function AuthProbe() {
  const { user, isAuthenticated, isLoading, login, logout } = useAuth()
  if (isLoading) return <div>Loading...</div>
  return (
    <div>
      <span data-testid="auth-status">{isAuthenticated ? `Authenticated:${user?.email}` : 'Unauthenticated'}</span>
      <button type="button" onClick={() => login({ email: 'a@b.com', password: 'Password123!' })}>
        DoLogin
      </button>
      <button type="button" onClick={() => logout()}>
        DoLogout
      </button>
    </div>
  )
}

describe('AuthContext', () => {
  it('handles bootstrap, login, and logout state transitions', async () => {
    const user = userEvent.setup()
    vi.spyOn(apiClientModule, 'performTokenRefresh').mockResolvedValueOnce(null)
    vi.spyOn(authService, 'login').mockResolvedValueOnce({
      user: {
        id: 1,
        first_name: 'Alex',
        last_name: 'Rivera',
        full_name: 'Alex Rivera',
        email: 'a@b.com',
        active: true,
        super_admin: false,
        created_at: '',
        updated_at: '',
      },
      access_token: 'jwt-token',
      token_type: 'Bearer',
      expires_in: 900,
    })
    vi.spyOn(authService, 'getMe').mockResolvedValueOnce({
      user: {
        id: 1,
        first_name: 'Alex',
        last_name: 'Rivera',
        full_name: 'Alex Rivera',
        email: 'a@b.com',
        active: true,
        super_admin: false,
        created_at: '',
        updated_at: '',
      },
      organizations: [],
    })
    vi.spyOn(authService, 'logout').mockResolvedValueOnce()

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('auth-status')).toHaveTextContent('Unauthenticated')
    })

    await user.click(screen.getByText('DoLogin'))
    await waitFor(() => {
      expect(screen.getByTestId('auth-status')).toHaveTextContent('Authenticated:a@b.com')
    })

    await user.click(screen.getByText('DoLogout'))
    await waitFor(() => {
      expect(screen.getByTestId('auth-status')).toHaveTextContent('Unauthenticated')
    })
  })
})
