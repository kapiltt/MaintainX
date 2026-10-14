import type { ApiSuccessResponse } from '../../types/auth'
import type { BillingType, Invoice, Payment, PaymentMethod } from '../../types/billing'
import { apiClient } from './client'

export const billingApi = {
  async listInvoices(orgId: number | string, buildingId: number | string, status?: string): Promise<Invoice[]> {
    const { data } = await apiClient.get<ApiSuccessResponse<Invoice[]>>(
      `/organizations/${orgId}/buildings/${buildingId}/invoices`,
      { params: status ? { status } : undefined },
    )
    return data.data
  },

  async createInvoice(
    orgId: number | string,
    buildingId: number | string,
    input: {
      unit_id: number
      billing_type: BillingType
      billing_period?: string
      title: string
      total_amount: string
      due_on?: string
    },
  ): Promise<Invoice> {
    const { data } = await apiClient.post<ApiSuccessResponse<Invoice>>(
      `/organizations/${orgId}/buildings/${buildingId}/invoices`,
      { invoice: input },
    )
    return data.data
  },

  async generateFromExpense(
    orgId: number | string,
    buildingId: number | string,
    input: { expense_id: number; billing_type: BillingType; billing_period?: string },
  ): Promise<Invoice[]> {
    const { data } = await apiClient.post<ApiSuccessResponse<Invoice[]>>(
      `/organizations/${orgId}/buildings/${buildingId}/invoices/generate_from_expense`,
      input,
    )
    return data.data
  },

  async voidInvoice(
    orgId: number | string,
    buildingId: number | string,
    invoiceId: number,
    reason?: string,
  ): Promise<Invoice> {
    const { data } = await apiClient.post<ApiSuccessResponse<Invoice>>(
      `/organizations/${orgId}/buildings/${buildingId}/invoices/${invoiceId}/void`,
      { reason },
    )
    return data.data
  },

  async listPayments(orgId: number | string, buildingId: number | string, status?: string): Promise<Payment[]> {
    const { data } = await apiClient.get<ApiSuccessResponse<Payment[]>>(
      `/organizations/${orgId}/buildings/${buildingId}/payments`,
      { params: status ? { status } : undefined },
    )
    return data.data
  },

  async submitPayment(
    orgId: number | string,
    buildingId: number | string,
    invoiceId: number,
    input: { amount: string; payment_method: PaymentMethod; reference_number?: string; notes?: string },
  ): Promise<Payment> {
    const { data } = await apiClient.post<ApiSuccessResponse<Payment>>(
      `/organizations/${orgId}/buildings/${buildingId}/invoices/${invoiceId}/payments`,
      { payment: input },
    )
    return data.data
  },

  async verifyPayment(orgId: number | string, buildingId: number | string, paymentId: number): Promise<Payment> {
    const { data } = await apiClient.post<ApiSuccessResponse<Payment>>(
      `/organizations/${orgId}/buildings/${buildingId}/payments/${paymentId}/verify`,
    )
    return data.data
  },

  async rejectPayment(
    orgId: number | string,
    buildingId: number | string,
    paymentId: number,
    reason: string,
  ): Promise<Payment> {
    const { data } = await apiClient.post<ApiSuccessResponse<Payment>>(
      `/organizations/${orgId}/buildings/${buildingId}/payments/${paymentId}/reject`,
      { reason },
    )
    return data.data
  },

  async reversePayment(
    orgId: number | string,
    buildingId: number | string,
    paymentId: number,
    reason: string,
  ): Promise<Payment> {
    const { data } = await apiClient.post<ApiSuccessResponse<Payment>>(
      `/organizations/${orgId}/buildings/${buildingId}/payments/${paymentId}/reverse`,
      { reason },
    )
    return data.data
  },
}
