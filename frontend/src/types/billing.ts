export type BillingType = 'monthly' | 'one_time'
export type InvoiceStatus = 'unpaid' | 'partially_paid' | 'paid' | 'overdue' | 'void'
export type PaymentMethod = 'cash' | 'upi' | 'bank_transfer' | 'online_gateway'
export type PaymentStatus = 'pending' | 'verified' | 'rejected' | 'reversed'

export const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
  { value: 'upi', label: 'UPI' },
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'online_gateway', label: 'Online Gateway' },
  { value: 'cash', label: 'Cash' },
]

export const INVOICE_STATUS_FILTERS: { value: string; label: string }[] = [
  { value: '', label: 'All Statuses' },
  { value: 'unpaid', label: 'Unpaid' },
  { value: 'partially_paid', label: 'Partially Paid' },
  { value: 'paid', label: 'Paid' },
  { value: 'overdue', label: 'Overdue' },
]

export interface Invoice {
  id: number
  organization_id: number
  building_id: number
  unit_id: number
  unit_number: string
  expense_id: number | null
  invoice_number: string
  billing_type: BillingType
  billing_period: string | null
  title: string
  description: string | null
  total_amount: string
  paid_amount: string
  balance_due: string
  currency: string
  status: InvoiceStatus
  issued_on: string
  due_on: string
  created_at: string
}

export interface Payment {
  id: number
  organization_id: number
  building_id: number
  invoice_id: number
  invoice_number: string
  unit_number: string
  submitted_by_user_id: number
  submitted_by_name: string
  amount: string
  currency: string
  payment_method: PaymentMethod
  status: PaymentStatus
  reference_number: string | null
  paid_on: string
  rejection_reason: string | null
  reversal_reason: string | null
  notes: string | null
  created_at: string
}
