import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { BuildingDetailPage } from '../features/buildings/BuildingDetailPage'
import { buildingsApi } from '../services/api/buildings'
import { createMockAuthValue, renderWithProviders } from './testUtils'

describe('BuildingDetailPage', () => {
  it('renders building header, units table, and tabs', async () => {
    vi.spyOn(buildingsApi, 'get').mockResolvedValueOnce({
      id: 5,
      organization_id: 10,
      name: 'Harbor Plaza',
      code: 'HP-1',
      building_type: 'commercial',
      status: 'active',
      address_line_1: null,
      address_line_2: null,
      city: null,
      state: null,
      postal_code: null,
      country: null,
      total_area_sqft: '3200.50',
      effective_user_role: 'building_admin',
      effective_user_role_label: 'Building Admin / Secretary',
      created_at: '',
      updated_at: '',
    })
    vi.spyOn(buildingsApi, 'getStructure').mockResolvedValueOnce({
      regions: [],
      wings: [],
      floors: [],
    })
    vi.spyOn(buildingsApi, 'listUnits').mockResolvedValueOnce([
      {
        id: 100,
        organization_id: 10,
        building_id: 5,
        floor_id: null,
        wing_id: null,
        region_id: null,
        owner_user_id: null,
        tenant_user_id: null,
        unit_number: 'OFF-201',
        unit_type: 'office',
        area_sqft: '3200.50',
        occupancy_status: 'occupied',
        billable: true,
        description: null,
      },
    ])

    renderWithProviders(
      <Routes>
        <Route path="/organizations/:id/buildings/:buildingId" element={<BuildingDetailPage />} />
      </Routes>,
      {
        route: '/organizations/10/buildings/5',
        authValue: createMockAuthValue({ isAuthenticated: true }),
      },
    )

    expect(await screen.findByText('Harbor Plaza')).toBeInTheDocument()
    expect(await screen.findByText('OFF-201')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /add unit \/ facility/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /floors, wings & regions/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /building roles/i })).toBeInTheDocument()
  })

  it('paginates units table when more than 10 units exist', async () => {
    const user = userEvent.setup()

    vi.spyOn(buildingsApi, 'get').mockResolvedValueOnce({
      id: 5,
      organization_id: 10,
      name: 'Harbor Plaza',
      code: 'HP-1',
      building_type: 'commercial',
      status: 'active',
      address_line_1: null,
      address_line_2: null,
      city: null,
      state: null,
      postal_code: null,
      country: null,
      total_area_sqft: '12000.00',
      effective_user_role: 'building_admin',
      effective_user_role_label: 'Building Admin / Secretary',
      created_at: '',
      updated_at: '',
    })
    vi.spyOn(buildingsApi, 'getStructure').mockResolvedValueOnce({
      regions: [],
      wings: [],
      floors: [],
    })
    vi.spyOn(buildingsApi, 'listUnits').mockResolvedValueOnce(
      Array.from({ length: 12 }, (_, idx) => ({
        id: idx + 1,
        organization_id: 10,
        building_id: 5,
        floor_id: null,
        wing_id: null,
        region_id: null,
        owner_user_id: null,
        tenant_user_id: null,
        unit_number: `U-${idx + 1}`,
        unit_type: 'flat' as const,
        area_sqft: '1000.00',
        occupants_count: 1,
        occupancy_status: 'occupied' as const,
        billable: true,
        description: null,
      })),
    )

    renderWithProviders(
      <Routes>
        <Route path="/organizations/:id/buildings/:buildingId" element={<BuildingDetailPage />} />
      </Routes>,
      {
        route: '/organizations/10/buildings/5',
        authValue: createMockAuthValue({ isAuthenticated: true }),
      },
    )

    expect(await screen.findByText('U-1')).toBeInTheDocument()
    expect(screen.queryByText('U-11')).not.toBeInTheDocument()
    expect(screen.getByText('Page 1 of 2')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /next page/i }))
    expect(await screen.findByText('U-11')).toBeInTheDocument()
    expect(screen.queryByText('U-1')).not.toBeInTheDocument()
    expect(screen.getByText('Page 2 of 2')).toBeInTheDocument()
  })
})
