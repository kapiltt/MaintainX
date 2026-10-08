export interface User {
  id: number
  first_name: string
  last_name: string
  full_name: string
  email: string
  active: boolean
  super_admin: boolean
  created_at: string
  updated_at: string
}

export interface ApiSuccessResponse<T> {
  success: true
  data: T
  meta?: Record<string, unknown>
}

export interface ApiErrorPayload {
  code: string
  message: string
  details?: Record<string, string[]>
}

export interface ApiErrorResponse {
  success: false
  error: ApiErrorPayload
}

export interface AuthPayload {
  user: User
  access_token: string
  token_type: string
  expires_in: number
}

export interface LoginInput {
  email: string
  password: string
}

export interface RegisterInput {
  first_name: string
  last_name: string
  email: string
  password: string
  password_confirmation: string
}
