import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { BuildingBillingPage } from '../features/billing/BuildingBillingPage'
import { billingApi } from '../services/api/billing'
import { buildingsApi } from '../services/api/buildings'
import { createMockAuthValue, renderWithProviders } from './testUtils'

describe('BuildingBillingPage', () => {
  it('renders invoices and payments tabs with statuses and verify/reverse actions', async () => {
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
    vi.spyOn(buildingsApi, 'listUnits').mockResolvedValueOnce([])
    vi.spyOn(billingApi, 'listInvoices').mockResolvedValueOnce([
      {
        id: 1,
        organization_id: 10,
        building_id: 5,
        unit_id: 101,
        unit_number: 'A-101',
        expense_id: null,
        invoice_number: 'INV-HP1-001',
        billing_type: 'monthly',
        billing_period: '2026-12',
        title: 'Monthly Maintenance — A-101',
        description: null,
        total_amount: '500.00',
        paid_amount: '200.00',
        balance_due: '300.00',
        currency: 'USD',
        status: 'partially_paid',
        issued_on: '2026-12-01',
        due_on: '2026-12-15',
        created_at: '',
      },
    ])
    vi.spyOn(billingApi, 'listPayments').mockResolvedValueOnce([
      {
        id: 9,
        organization_id: 10,
        building_id: 5,
        invoice_id: 1,
        invoice_number: 'INV-HP1-001',
        unit_number: 'A-101',
        submitted_by_user_id: 2,
        submitted_by_name: 'Jane Doe',
        amount: '200.00',
        currency: 'USD',
        payment_method: 'upi',
        status: 'pending',
        reference_number: 'UPI-888',
        paid_on: '2026-12-05',
        rejection_reason: null,
        reversal_reason: null,
        notes: null,
        created_at: '',
      },
    ])

    renderWithProviders(
      <Routes>
        <Route path="/organizations/:id/buildings/:buildingId/billing" element={<BuildingBillingPage />} />
      </Routes>,
      {
        route: '/organizations/10/buildings/5/billing',
        authValue: createMockAuthValue({ isAuthenticated: true }),
      },
    )

    expect(await screen.findByText('INV-HP1-001')).toBeInTheDocument()
    expect(screen.getByText('partially paid')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /payments \(1\)/i }))
    expect(await screen.findByText('UPI-888')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /verify payment 9/i })).toBeInTheDocument()
  })
})
