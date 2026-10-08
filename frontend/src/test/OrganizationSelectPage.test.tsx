import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { OrganizationSelectPage } from '../features/organizations/OrganizationSelectPage'
import { organizationsApi } from '../services/api/organizations'
import { createMockAuthValue, renderWithProviders } from './testUtils'

describe('OrganizationSelectPage', () => {
  it('renders organizations with roles and allows selecting an organization', async () => {
    const user = userEvent.setup()
    const selectOrganization = vi.fn()

    vi.spyOn(organizationsApi, 'list').mockResolvedValueOnce([
      {
        id: 10,
        name: 'Oakridge Towers',
        slug: 'oakridge-towers',
        status: 'active',
        current_user_role: 'building_admin',
        current_user_role_label: 'Building Admin / Secretary',
        created_at: '',
        updated_at: '',
      },
      {
        id: 20,
        name: 'Harbor Lofts',
        slug: 'harbor-lofts',
        status: 'active',
        current_user_role: 'treasurer',
        current_user_role_label: 'Treasurer',
        created_at: '',
        updated_at: '',
      },
    ])

    renderWithProviders(<OrganizationSelectPage />, {
      authValue: createMockAuthValue({ isAuthenticated: true, selectOrganization }),
    })

    expect(await screen.findByText('Oakridge Towers')).toBeInTheDocument()
    expect(screen.getByText('Building Admin / Secretary')).toBeInTheDocument()
    expect(screen.getByText('Harbor Lofts')).toBeInTheDocument()
    expect(screen.getByText('Treasurer')).toBeInTheDocument()

    const selectButtons = screen.getAllByRole('button', { name: /select/i })
    await user.click(selectButtons[0])

    await waitFor(() => {
      expect(selectOrganization).toHaveBeenCalledWith(10)
    })
  })

  it('displays an API error alert when loading organizations fails', async () => {
    vi.spyOn(organizationsApi, 'list').mockRejectedValueOnce(new Error('Network error'))

    renderWithProviders(<OrganizationSelectPage />, {
      authValue: createMockAuthValue({ isAuthenticated: true }),
    })

    expect(await screen.findByRole('alert')).toHaveTextContent('Network error')
  })
})
