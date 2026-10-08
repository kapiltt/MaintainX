import type { ApiSuccessResponse, AuthPayload, LoginInput, RegisterInput, User } from '../../types/auth'
import type { Organization } from '../../types/organization'
import { apiClient } from '../api/client'
import { tokenStore } from './tokenStore'

export interface MePayload {
  user: User
  organizations: Organization[]
}

export const authService = {
  async login(input: LoginInput): Promise<AuthPayload> {
    const { data } = await apiClient.post<ApiSuccessResponse<AuthPayload>>('/auth/login', input)
    tokenStore.setAccessToken(data.data.access_token)
    return data.data
  },

  async register(input: RegisterInput): Promise<AuthPayload> {
    const { data } = await apiClient.post<ApiSuccessResponse<AuthPayload>>('/auth/register', input)
    tokenStore.setAccessToken(data.data.access_token)
    return data.data
  },

  async refresh(): Promise<AuthPayload> {
    const { data } = await apiClient.post<ApiSuccessResponse<AuthPayload>>('/auth/refresh', {})
    tokenStore.setAccessToken(data.data.access_token)
    return data.data
  },

  async logout(): Promise<void> {
    try {
      await apiClient.delete('/auth/logout')
    } finally {
      tokenStore.clearAccessToken()
    }
  },

  async getMe(): Promise<MePayload> {
    const { data } = await apiClient.get<ApiSuccessResponse<MePayload>>('/auth/me')
    return data.data
  },
}
