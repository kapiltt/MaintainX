import type { ApiSuccessResponse } from '../../types/auth'
import type { AllocationMethod, AllocationPreview, Expense, ExpenseCategory } from '../../types/expense'
import { apiClient } from './client'

export const expensesApi = {
  async listCategories(orgId: number | string): Promise<ExpenseCategory[]> {
    const { data } = await apiClient.get<ApiSuccessResponse<ExpenseCategory[]>>(
      `/organizations/${orgId}/expense_categories`,
    )
    return data.data
  },

  async createCategory(
    orgId: number | string,
    input: { name: string; code?: string; description?: string },
  ): Promise<ExpenseCategory> {
    const { data } = await apiClient.post<ApiSuccessResponse<ExpenseCategory>>(
      `/organizations/${orgId}/expense_categories`,
      { expense_category: input },
    )
    return data.data
  },

  async list(orgId: number | string, buildingId: number | string): Promise<Expense[]> {
    const { data } = await apiClient.get<ApiSuccessResponse<Expense[]>>(
      `/organizations/${orgId}/buildings/${buildingId}/expenses`,
    )
    return data.data
  },

  async get(orgId: number | string, buildingId: number | string, expenseId: number | string): Promise<Expense> {
    const { data } = await apiClient.get<ApiSuccessResponse<Expense>>(
      `/organizations/${orgId}/buildings/${buildingId}/expenses/${expenseId}`,
    )
    return data.data
  },

  async create(
    orgId: number | string,
    buildingId: number | string,
    input: {
      expense_category_id: number
      title: string
      description?: string
      amount: string
      expense_date: string
      allocation_method: AllocationMethod
      allocation_config: Record<string, unknown>
      receipt_url?: string
      receipt_reference?: string
    },
  ): Promise<Expense> {
    const { data } = await apiClient.post<ApiSuccessResponse<Expense>>(
      `/organizations/${orgId}/buildings/${buildingId}/expenses`,
      { expense: input },
    )
    return data.data
  },

  async preview(
    orgId: number | string,
    buildingId: number | string,
    input: {
      amount: string
      allocation_method: AllocationMethod
      allocation_config: Record<string, unknown>
    },
  ): Promise<AllocationPreview> {
    const { data } = await apiClient.post<ApiSuccessResponse<AllocationPreview>>(
      `/organizations/${orgId}/buildings/${buildingId}/expenses/preview`,
      { expense: input },
    )
    return data.data
  },

  async publish(orgId: number | string, buildingId: number | string, expenseId: number): Promise<Expense> {
    const { data } = await apiClient.post<ApiSuccessResponse<Expense>>(
      `/organizations/${orgId}/buildings/${buildingId}/expenses/${expenseId}/publish`,
    )
    return data.data
  },

  async update(
    orgId: number | string,
    buildingId: number | string,
    expenseId: number,
    input: Partial<{
      expense_category_id: number
      title: string
      description: string
      amount: string
      expense_date: string
      allocation_method: AllocationMethod
      allocation_config: Record<string, unknown>
      receipt_url: string
      receipt_reference: string
    }>,
  ): Promise<Expense> {
    const { data } = await apiClient.patch<ApiSuccessResponse<Expense>>(
      `/organizations/${orgId}/buildings/${buildingId}/expenses/${expenseId}`,
      { expense: input },
    )
    return data.data
  },

  async revise(orgId: number | string, buildingId: number | string, expenseId: number): Promise<Expense> {
    const { data } = await apiClient.post<ApiSuccessResponse<Expense>>(
      `/organizations/${orgId}/buildings/${buildingId}/expenses/${expenseId}/revise`,
    )
    return data.data
  },
}
