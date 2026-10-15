import { screen } from '@testing-library/react'
import { Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { BuildingOperationsPage } from '../features/operations/BuildingOperationsPage'
import { buildingsApi } from '../services/api/buildings'
import { operationsApi } from '../services/api/operations'
import { createMockAuthValue, renderWithProviders } from './testUtils'

describe('BuildingOperationsPage', () => {
  it('renders financial summary cards and maintenance work orders', async () => {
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
      effective_user_role: 'building_admin',
      effective_user_role_label: 'Building Admin / Secretary',
      created_at: '',
      updated_at: '',
    })
    vi.spyOn(buildingsApi, 'listUnits').mockResolvedValueOnce([])
    vi.spyOn(operationsApi, 'getFinancialSummary').mockResolvedValueOnce({
      building_id: 5,
      building_name: 'Harbor Plaza',
      total_units: 12,
      total_published_expenses: '1200.00',
      draft_expenses_count: 1,
      total_invoiced: '1200.00',
      total_collected: '800.00',
      total_outstanding: '400.00',
      overdue_amount: '150.00',
      invoice_counts_by_status: { paid: 8, unpaid: 4 },
      payment_counts_by_status: { verified: 8 },
      maintenance_counts_by_status: { open: 1 },
      expenses_by_category: [{ category_name: 'Utilities', total_amount: '1200.00' }],
    })
    vi.spyOn(operationsApi, 'listMaintenanceRequests').mockResolvedValueOnce([
      {
        id: 1,
        organization_id: 10,
        building_id: 5,
        unit_id: null,
        unit_number: null,
        reported_by_user_id: 2,
        reported_by_name: 'Jane Doe',
        assigned_to_user_id: null,
        assigned_to_name: null,
        ticket_number: 'WO-HP1-001',
        title: 'Lobby Light Replacement',
        description: 'LED flickering',
        category: 'electrical',
        priority: 'high',
        status: 'open',
        estimated_cost: '50.00',
        actual_cost: '0.00',
        resolution_notes: null,
        resolved_at: null,
        created_at: '',
      },
    ])

    renderWithProviders(
      <Routes>
        <Route path="/organizations/:id/buildings/:buildingId/operations" element={<BuildingOperationsPage />} />
      </Routes>,
      {
        route: '/organizations/10/buildings/5/operations',
        authValue: createMockAuthValue({ isAuthenticated: true }),
      },
    )

    expect(await screen.findByText('INR 800.00')).toBeInTheDocument()
    expect(screen.getByText('WO-HP1-001')).toBeInTheDocument()
    expect(screen.getByText('Lobby Light Replacement')).toBeInTheDocument()
  })
})
