import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { BuildingExpensesPage } from '../features/expenses/BuildingExpensesPage'
import { buildingsApi } from '../services/api/buildings'
import { expensesApi } from '../services/api/expenses'
import { createMockAuthValue, renderWithProviders } from './testUtils'

describe('BuildingExpensesPage', () => {
  it('renders expenses and displays allocation preview with exclusion reasons', async () => {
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
      total_area_sqft: '2000.00',
      effective_user_role: 'treasurer',
      effective_user_role_label: 'Treasurer',
      created_at: '',
      updated_at: '',
    })
    vi.spyOn(expensesApi, 'listCategories').mockResolvedValueOnce([
      { id: 1, organization_id: 10, name: 'Utilities', code: 'UTIL', description: null, active: true },
    ])
    vi.spyOn(buildingsApi, 'listUnits').mockResolvedValueOnce([
      {
        id: 101,
        organization_id: 10,
        building_id: 5,
        floor_id: null,
        wing_id: null,
        region_id: null,
        owner_user_id: null,
        tenant_user_id: null,
        unit_number: 'A-101',
        unit_type: 'apartment',
        area_sqft: '1000.00',
        occupancy_status: 'occupied',
        billable: true,
        description: null,
      },
    ])
    vi.spyOn(expensesApi, 'list').mockResolvedValueOnce([
      {
        id: 50,
        organization_id: 10,
        building_id: 5,
        expense_category_id: 1,
        category_name: 'Utilities',
        title: 'Water Bill',
        description: null,
        amount: '300.00',
        currency: 'USD',
        expense_date: '2026-12-01',
        allocation_method: 'equal',
        allocation_config: {},
        receipt_url: null,
        receipt_reference: 'INV-1',
        status: 'draft',
        published_at: null,
      },
    ])
    vi.spyOn(expensesApi, 'preview').mockResolvedValueOnce({
      total_amount: '1000.00',
      allocated_total: '1000.00',
      reconciled: true,
      included_count: 1,
      excluded_count: 1,
      allocations: [
        {
          unit_id: 101,
          unit_number: 'A-101',
          unit_type: 'apartment',
          included: true,
          exclusion_reason: null,
          allocation_basis_value: '1',
          share_percentage: '100.0',
          amount: '1000.00',
        },
        {
          unit_id: 102,
          unit_number: 'GYM-1',
          unit_type: 'common_facility',
          included: false,
          exclusion_reason: 'Non-billable unit',
          allocation_basis_value: '0',
          share_percentage: '0.0',
          amount: '0.00',
        },
      ],
    })

    renderWithProviders(
      <Routes>
        <Route path="/organizations/:id/buildings/:buildingId/expenses" element={<BuildingExpensesPage />} />
      </Routes>,
      {
        route: '/organizations/10/buildings/5/expenses',
        authValue: createMockAuthValue({ isAuthenticated: true }),
      },
    )

    expect(await screen.findByText('Water Bill')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /new expense/i }))
    await user.click(screen.getByRole('button', { name: /preview allocation/i }))

    expect(await screen.findByText('Allocation Preview')).toBeInTheDocument()
    expect(screen.getByText('Non-billable unit')).toBeInTheDocument()
    expect(screen.getByText('1000.00')).toBeInTheDocument()
  })
})
