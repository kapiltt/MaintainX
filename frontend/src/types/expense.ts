export type AllocationMethod =
  | 'equal'
  | 'area_based'
  | 'person_based'
  | 'floor_based'
  | 'region_based'
  | 'selected_units'
  | 'custom_percentage'
  | 'usage_based'

export const ALLOCATION_METHODS: { value: AllocationMethod; label: string }[] = [
  { value: 'equal', label: 'Equal Distribution' },
  { value: 'area_based', label: 'Area-Based Distribution' },
  { value: 'person_based', label: 'Person-Based Distribution (Per Occupant)' },
  { value: 'floor_based', label: 'Floor-Based Distribution' },
  { value: 'region_based', label: 'Region-Based Distribution' },
  { value: 'selected_units', label: 'Selected-Unit Distribution' },
  { value: 'custom_percentage', label: 'Custom Percentage Distribution' },
  { value: 'usage_based', label: 'Usage-Based Distribution' },
]

export interface ExpenseCategory {
  id: number
  organization_id: number
  name: string
  code: string
  description: string | null
  active: boolean
}

export interface ExpenseAllocationItem {
  id?: number
  unit_id: number
  unit_number: string
  unit_type: string
  included: boolean
  exclusion_reason: string | null
  allocation_basis_value: string | null
  share_percentage: string
  amount: string
}

export interface AllocationPreview {
  total_amount: string
  allocated_total: string
  reconciled: boolean
  included_count: number
  excluded_count: number
  allocations: ExpenseAllocationItem[]
}

export interface Expense {
  id: number
  organization_id: number
  building_id: number
  expense_category_id: number
  category_name: string
  title: string
  description: string | null
  amount: string
  currency: string
  expense_date: string
  allocation_method: AllocationMethod
  allocation_config: Record<string, unknown>
  receipt_url: string | null
  receipt_reference: string | null
  status: 'draft' | 'published' | 'cancelled'
  published_at: string | null
  allocations?: ExpenseAllocationItem[]
}
