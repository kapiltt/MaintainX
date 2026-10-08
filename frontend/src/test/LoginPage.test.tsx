import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError, AxiosHeaders } from 'axios'
import { describe, expect, it, vi } from 'vitest'
import { LoginPage } from '../features/authentication/LoginPage'
import { createMockAuthValue, renderWithProviders } from './testUtils'

describe('LoginPage', () => {
  it('shows Zod validation errors for invalid email and missing password', async () => {
    const user = userEvent.setup()
    renderWithProviders(<LoginPage />)

    await user.type(screen.getByLabelText(/email address/i), 'not-an-email')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    expect(await screen.findByText(/enter a valid email address/i)).toBeInTheDocument()
    expect(screen.getByText(/password is required/i)).toBeInTheDocument()
  })

  it('displays API error message when login fails', async () => {
    const user = userEvent.setup()
    const axiosError = new AxiosError(
      'Request failed',
      'ERR_BAD_REQUEST',
      undefined,
      undefined,
      {
        status: 401,
        statusText: 'Unauthorized',
        headers: new AxiosHeaders(),
        config: { headers: new AxiosHeaders() },
        data: {
          success: false,
          error: { code: 'invalid_credentials', message: 'Invalid email or password' },
        },
      },
    )

    const loginMock = vi.fn().mockRejectedValueOnce(axiosError)
    renderWithProviders(<LoginPage />, {
      authValue: createMockAuthValue({ login: loginMock }),
    })

    await user.type(screen.getByLabelText(/email address/i), 'alex@example.com')
    await user.type(screen.getByLabelText(/password/i), 'WrongPass123')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Invalid email or password')
    })
  })
})
