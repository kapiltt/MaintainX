import { fireEvent, screen } from '@testing-library/react'
import { Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { ActivityLogsPage } from '../features/operations/ActivityLogsPage'
import { operationsApi } from '../services/api/operations'
import { createMockAuthValue, renderWithProviders } from './testUtils'

describe('ActivityLogsPage', () => {
  it('renders notifications and navigates on click', async () => {
    vi.spyOn(operationsApi, 'listNotifications').mockResolvedValueOnce([
      {
        id: 1,
        organization_id: 10,
        user_id: 2,
        title: 'Work Order Assigned: WO-1',
        body: 'Assigned to you',
        notification_type: 'maintenance',
        read: false,
        read_at: null,
        metadata: { building_id: 5, maintenance_request_id: 1 },
        created_at: '',
      },
    ])
    const markReadSpy = vi.spyOn(operationsApi, 'markNotificationRead').mockResolvedValueOnce({
      id: 1,
      organization_id: 10,
      user_id: 2,
      title: 'Work Order Assigned: WO-1',
      body: 'Assigned to you',
      notification_type: 'maintenance',
      read: true,
      read_at: '2026-12-15T10:00:00Z',
      metadata: { building_id: 5, maintenance_request_id: 1 },
      created_at: '',
    })

    renderWithProviders(
      <Routes>
        <Route path="/organizations/:id/activity" element={<ActivityLogsPage />} />
        <Route path="/organizations/:id/buildings/:buildingId/operations" element={<div>Operations Target</div>} />
      </Routes>,
      {
        route: '/organizations/10/activity',
        authValue: createMockAuthValue({ isAuthenticated: true }),
      },
    )

    const notifTitle = await screen.findByText('Work Order Assigned: WO-1')
    fireEvent.click(notifTitle)

    expect(await screen.findByText('Operations Target')).toBeInTheDocument()
    expect(markReadSpy).toHaveBeenCalledWith('10', 1)
  })
})
