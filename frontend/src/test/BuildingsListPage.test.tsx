import { screen } from '@testing-library/react'
import { Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { BuildingsListPage } from '../features/buildings/BuildingsListPage'
import { buildingsApi } from '../services/api/buildings'
import { createMockAuthValue, renderWithProviders } from './testUtils'

describe('BuildingsListPage', () => {
  it('renders buildings with code, type, area, and effective role', async () => {
    vi.spyOn(buildingsApi, 'list').mockResolvedValueOnce([
      {
        id: 1,
        organization_id: 10,
        name: 'Skyline Tower A',
        code: 'SKY-A',
        building_type: 'mixed_use',
        status: 'active',
        address_line_1: '100 Main St',
        address_line_2: null,
        city: 'Austin',
        state: 'TX',
        postal_code: '78701',
        country: 'US',
        total_area_sqft: '15000.00',
        effective_user_role: 'building_admin',
        effective_user_role_label: 'Building Admin / Secretary',
        created_at: '',
        updated_at: '',
      },
    ])

    renderWithProviders(
      <Routes>
        <Route path="/organizations/:id/buildings" element={<BuildingsListPage />} />
      </Routes>,
      {
        route: '/organizations/10/buildings',
        authValue: createMockAuthValue({
          isAuthenticated: true,
          selectedOrganization: {
            id: 10,
            name: 'Skyline HOA',
            slug: 'skyline-hoa',
            status: 'active',
            current_user_role: 'building_admin',
            current_user_role_label: 'Building Admin / Secretary',
            created_at: '',
            updated_at: '',
          },
        }),
      },
    )

    expect(await screen.findByText('Skyline Tower A')).toBeInTheDocument()
    expect(screen.getByText(/SKY-A/)).toBeInTheDocument()
    expect(screen.getByText(/15000.00 sq.ft/)).toBeInTheDocument()
    expect(screen.getByText('Building Admin / Secretary')).toBeInTheDocument()
  })
})
