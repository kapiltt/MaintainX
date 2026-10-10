import { screen } from '@testing-library/react'
import { Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { UnitDetailPage } from '../features/buildings/UnitDetailPage'
import { buildingsApi } from '../services/api/buildings'
import { organizationsApi } from '../services/api/organizations'
import { createMockAuthValue, renderWithProviders } from './testUtils'

describe('UnitDetailPage', () => {
  it('renders unit show page with location, area, and resident details', async () => {
    vi.spyOn(buildingsApi, 'get').mockResolvedValueOnce({
      id: 5,
      organization_id: 10,
      name: 'Harbor Plaza',
      code: 'HP-1',
      building_type: 'residential',
      status: 'active',
      address_line_1: null,
      address_line_2: null,
      city: null,
      state: null,
      postal_code: null,
      country: null,
      total_area_sqft: '1000.00',
      effective_user_role: 'building_admin',
      effective_user_role_label: 'Building Admin / Secretary',
      created_at: '',
      updated_at: '',
    })
    vi.spyOn(buildingsApi, 'getUnit').mockResolvedValueOnce({
      id: 101,
      organization_id: 10,
      building_id: 5,
      floor_id: 1,
      floor_name: 'First',
      floor_number: 1,
      wing_id: 2,
      wing_name: 'West Wing',
      region_id: null,
      region_name: null,
      owner_user_id: null,
      owner_user: null,
      tenant_user_id: null,
      tenant_user: null,
      unit_number: '101',
      unit_type: 'apartment',
      area_sqft: '1000.00',
      occupancy_status: 'occupied',
      billable: true,
      description: null,
      total_allocated_expenses: '250.00',
      expense_allocations: [
        {
          id: 1,
          expense_id: 12,
          expense_title: 'Monthly Water Supply',
          category_name: 'Utilities',
          expense_date: '2026-12-01',
          allocation_method: 'equal',
          expense_total_amount: '500.00',
          currency: 'USD',
          included: true,
          exclusion_reason: null,
          share_percentage: '50.0',
          amount: '250.00',
        },
      ],
    })
    vi.spyOn(buildingsApi, 'getStructure').mockResolvedValueOnce({ regions: [], wings: [], floors: [] })
    vi.spyOn(organizationsApi, 'listMembers').mockResolvedValueOnce([])

    renderWithProviders(
      <Routes>
        <Route path="/organizations/:id/buildings/:buildingId/units/:unitId" element={<UnitDetailPage />} />
      </Routes>,
      {
        route: '/organizations/10/buildings/5/units/101',
        authValue: createMockAuthValue({ isAuthenticated: true }),
      },
    )

    expect(await screen.findByText('101')).toBeInTheDocument()
    expect(screen.getByText('First (#1)')).toBeInTheDocument()
    expect(screen.getByText('West Wing')).toBeInTheDocument()
    expect(screen.getByText('1000.00 sq.ft')).toBeInTheDocument()
    expect(screen.getByText('Monthly Water Supply')).toBeInTheDocument()
    expect(screen.getByText('USD 250.00')).toBeInTheDocument()
  })
})
