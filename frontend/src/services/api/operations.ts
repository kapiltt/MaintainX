import type { ApiSuccessResponse } from '../../types/auth'
import type {
  AppNotification,
  BuildingFinancialSummary,
  MaintenanceCategory,
  MaintenancePriority,
  MaintenanceRequest,
  MaintenanceStatus,
} from '../../types/operations'
import { apiClient } from './client'

export const operationsApi = {
  async getFinancialSummary(orgId: number | string, buildingId: number | string): Promise<BuildingFinancialSummary> {
    const { data } = await apiClient.get<ApiSuccessResponse<BuildingFinancialSummary>>(
      `/organizations/${orgId}/buildings/${buildingId}/reports/financial_summary`,
    )
    return data.data
  },

  async listMaintenanceRequests(orgId: number | string, buildingId: number | string): Promise<MaintenanceRequest[]> {
    const { data } = await apiClient.get<ApiSuccessResponse<MaintenanceRequest[]>>(
      `/organizations/${orgId}/buildings/${buildingId}/maintenance_requests`,
    )
    return data.data
  },

  async createMaintenanceRequest(
    orgId: number | string,
    buildingId: number | string,
    input: {
      unit_id?: number | null
      title: string
      description: string
      category: MaintenanceCategory
      priority: MaintenancePriority
    },
  ): Promise<MaintenanceRequest> {
    const { data } = await apiClient.post<ApiSuccessResponse<MaintenanceRequest>>(
      `/organizations/${orgId}/buildings/${buildingId}/maintenance_requests`,
      { maintenance_request: input },
    )
    return data.data
  },

  async updateMaintenanceStatus(
    orgId: number | string,
    buildingId: number | string,
    requestId: number,
    input: { status: MaintenanceStatus; actual_cost?: string; resolution_notes?: string },
  ): Promise<MaintenanceRequest> {
    const { data } = await apiClient.patch<ApiSuccessResponse<MaintenanceRequest>>(
      `/organizations/${orgId}/buildings/${buildingId}/maintenance_requests/${requestId}`,
      { maintenance_request: input },
    )
    return data.data
  },

  async assignWorkOrder(
    orgId: number | string,
    buildingId: number | string,
    requestId: number,
    assignedToUserId: number,
  ): Promise<MaintenanceRequest> {
    const { data } = await apiClient.post<ApiSuccessResponse<MaintenanceRequest>>(
      `/organizations/${orgId}/buildings/${buildingId}/maintenance_requests/${requestId}/assign`,
      { assigned_to_user_id: assignedToUserId },
    )
    return data.data
  },

  async listNotifications(orgId: number | string): Promise<AppNotification[]> {
    const { data } = await apiClient.get<ApiSuccessResponse<AppNotification[]>>(
      `/organizations/${orgId}/notifications`,
    )
    return data.data
  },

  async markNotificationRead(orgId: number | string, notificationId: number): Promise<AppNotification> {
    const { data } = await apiClient.patch<ApiSuccessResponse<AppNotification>>(
      `/organizations/${orgId}/notifications/${notificationId}/mark_read`,
    )
    return data.data
  },
}
