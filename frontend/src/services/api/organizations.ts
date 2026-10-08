import type { ApiSuccessResponse } from '../../types/auth'
import type {
  AddMemberInput,
  CreateOrganizationInput,
  Organization,
  OrganizationMember,
  UpdateMemberInput,
  UpdateOrganizationInput,
} from '../../types/organization'
import { apiClient } from './client'

export const organizationsApi = {
  async list(): Promise<Organization[]> {
    const { data } = await apiClient.get<ApiSuccessResponse<Organization[]>>('/organizations')
    return data.data
  },

  async get(id: number | string): Promise<Organization> {
    const { data } = await apiClient.get<ApiSuccessResponse<Organization>>(`/organizations/${id}`)
    return data.data
  },

  async create(input: CreateOrganizationInput): Promise<Organization> {
    const { data } = await apiClient.post<ApiSuccessResponse<Organization>>('/organizations', {
      organization: input,
    })
    return data.data
  },

  async update(id: number | string, input: UpdateOrganizationInput): Promise<Organization> {
    const { data } = await apiClient.patch<ApiSuccessResponse<Organization>>(`/organizations/${id}`, {
      organization: input,
    })
    return data.data
  },

  async listMembers(organizationId: number | string): Promise<OrganizationMember[]> {
    const { data } = await apiClient.get<ApiSuccessResponse<OrganizationMember[]>>(
      `/organizations/${organizationId}/members`,
    )
    return data.data
  },

  async addMember(organizationId: number | string, input: AddMemberInput): Promise<OrganizationMember> {
    const { data } = await apiClient.post<ApiSuccessResponse<OrganizationMember>>(
      `/organizations/${organizationId}/members`,
      { member: input },
    )
    return data.data
  },

  async updateMember(
    organizationId: number | string,
    membershipId: number | string,
    input: UpdateMemberInput,
  ): Promise<OrganizationMember> {
    const { data } = await apiClient.patch<ApiSuccessResponse<OrganizationMember>>(
      `/organizations/${organizationId}/members/${membershipId}`,
      { member: input },
    )
    return data.data
  },
}
