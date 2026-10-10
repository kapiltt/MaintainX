import type { ApiSuccessResponse } from '../../types/auth'
import type {
  Building,
  BuildingMember,
  BuildingStructure,
  BuildingType,
  Floor,
  OccupancyStatus,
  Region,
  Unit,
  UnitType,
  Wing,
} from '../../types/building'
import type { OrganizationRole } from '../../types/organization'
import { apiClient } from './client'

export const buildingsApi = {
  async list(orgId: number | string): Promise<Building[]> {
    const { data } = await apiClient.get<ApiSuccessResponse<Building[]>>(`/organizations/${orgId}/buildings`)
    return data.data
  },

  async get(orgId: number | string, buildingId: number | string): Promise<Building> {
    const { data } = await apiClient.get<ApiSuccessResponse<Building>>(
      `/organizations/${orgId}/buildings/${buildingId}`,
    )
    return data.data
  },

  async create(
    orgId: number | string,
    input: { name: string; code?: string; building_type: BuildingType; city?: string; address_line_1?: string },
  ): Promise<Building> {
    const { data } = await apiClient.post<ApiSuccessResponse<Building>>(`/organizations/${orgId}/buildings`, {
      building: input,
    })
    return data.data
  },

  async update(
    orgId: number | string,
    buildingId: number | string,
    input: {
      name?: string
      code?: string
      building_type?: BuildingType
      status?: 'active' | 'under_maintenance' | 'inactive'
      address_line_1?: string
      city?: string
      state?: string
      postal_code?: string
      country?: string
    },
  ): Promise<Building> {
    const { data } = await apiClient.patch<ApiSuccessResponse<Building>>(
      `/organizations/${orgId}/buildings/${buildingId}`,
      { building: input },
    )
    return data.data
  },

  async getStructure(orgId: number | string, buildingId: number | string): Promise<BuildingStructure> {
    const { data } = await apiClient.get<ApiSuccessResponse<BuildingStructure>>(
      `/organizations/${orgId}/buildings/${buildingId}/structure`,
    )
    return data.data
  },

  async createRegion(
    orgId: number | string,
    buildingId: number | string,
    input: { name: string; code: string; description?: string },
  ): Promise<Region> {
    const { data } = await apiClient.post<ApiSuccessResponse<Region>>(
      `/organizations/${orgId}/buildings/${buildingId}/regions`,
      { region: input },
    )
    return data.data
  },

  async deleteRegion(orgId: number | string, buildingId: number | string, regionId: number): Promise<void> {
    await apiClient.delete(`/organizations/${orgId}/buildings/${buildingId}/regions/${regionId}`)
  },

  async createWing(
    orgId: number | string,
    buildingId: number | string,
    input: { name: string; code: string },
  ): Promise<Wing> {
    const { data } = await apiClient.post<ApiSuccessResponse<Wing>>(
      `/organizations/${orgId}/buildings/${buildingId}/wings`,
      { wing: input },
    )
    return data.data
  },

  async deleteWing(orgId: number | string, buildingId: number | string, wingId: number): Promise<void> {
    await apiClient.delete(`/organizations/${orgId}/buildings/${buildingId}/wings/${wingId}`)
  },

  async createFloor(
    orgId: number | string,
    buildingId: number | string,
    input: { name: string; floor_number: number; wing_id?: number | null },
  ): Promise<Floor> {
    const { data } = await apiClient.post<ApiSuccessResponse<Floor>>(
      `/organizations/${orgId}/buildings/${buildingId}/floors`,
      { floor: input },
    )
    return data.data
  },

  async deleteFloor(orgId: number | string, buildingId: number | string, floorId: number): Promise<void> {
    await apiClient.delete(`/organizations/${orgId}/buildings/${buildingId}/floors/${floorId}`)
  },

  async listUnits(
    orgId: number | string,
    buildingId: number | string,
    filters?: { unitType?: string; floorId?: string },
  ): Promise<Unit[]> {
    const params: Record<string, string> = {}
    if (filters?.unitType) params.unit_type = filters.unitType
    if (filters?.floorId) params.floor_id = filters.floorId

    const { data } = await apiClient.get<ApiSuccessResponse<Unit[]>>(
      `/organizations/${orgId}/buildings/${buildingId}/units`,
      { params: Object.keys(params).length > 0 ? params : undefined },
    )
    return data.data
  },

  async getUnit(orgId: number | string, buildingId: number | string, unitId: number | string): Promise<Unit> {
    const { data } = await apiClient.get<ApiSuccessResponse<Unit>>(
      `/organizations/${orgId}/buildings/${buildingId}/units/${unitId}`,
    )
    return data.data
  },

  async createUnit(
    orgId: number | string,
    buildingId: number | string,
    input: {
      unit_number: string
      unit_type: UnitType
      area_sqft: string
      occupants_count?: number
      occupancy_status: OccupancyStatus
      billable: boolean
      floor_id?: number | null
      wing_id?: number | null
      region_id?: number | null
    },
  ): Promise<Unit> {
    const { data } = await apiClient.post<ApiSuccessResponse<Unit>>(
      `/organizations/${orgId}/buildings/${buildingId}/units`,
      { unit: input },
    )
    return data.data
  },

  async updateUnit(
    orgId: number | string,
    buildingId: number | string,
    unitId: number | string,
    input: {
      unit_number?: string
      unit_type?: UnitType
      area_sqft?: string
      occupants_count?: number
      occupancy_status?: OccupancyStatus
      billable?: boolean
      floor_id?: number | null
      wing_id?: number | null
      region_id?: number | null
      owner_user_id?: number | null
      tenant_user_id?: number | null
      description?: string
    },
  ): Promise<Unit> {
    const { data } = await apiClient.patch<ApiSuccessResponse<Unit>>(
      `/organizations/${orgId}/buildings/${buildingId}/units/${unitId}`,
      { unit: input },
    )
    return data.data
  },

  async deleteUnit(orgId: number | string, buildingId: number | string, unitId: number): Promise<void> {
    await apiClient.delete(`/organizations/${orgId}/buildings/${buildingId}/units/${unitId}`)
  },

  async listMembers(orgId: number | string, buildingId: number | string): Promise<BuildingMember[]> {
    const { data } = await apiClient.get<ApiSuccessResponse<BuildingMember[]>>(
      `/organizations/${orgId}/buildings/${buildingId}/members`,
    )
    return data.data
  },

  async assignMemberRole(
    orgId: number | string,
    buildingId: number | string,
    input: { email: string; role: OrganizationRole },
  ): Promise<BuildingMember> {
    const { data } = await apiClient.post<ApiSuccessResponse<BuildingMember>>(
      `/organizations/${orgId}/buildings/${buildingId}/members`,
      { member: input },
    )
    return data.data
  },
}
