export type MaintenanceCategory =
  | 'plumbing'
  | 'electrical'
  | 'hvac'
  | 'structural'
  | 'cleaning'
  | 'security'
  | 'elevator'
  | 'general'

export type MaintenancePriority = 'low' | 'medium' | 'high' | 'urgent'
export type MaintenanceStatus = 'open' | 'assigned' | 'in_progress' | 'resolved' | 'closed' | 'cancelled'

export const MAINTENANCE_CATEGORIES: { value: MaintenanceCategory; label: string }[] = [
  { value: 'general', label: 'General' },
  { value: 'plumbing', label: 'Plumbing' },
  { value: 'electrical', label: 'Electrical' },
  { value: 'hvac', label: 'HVAC' },
  { value: 'elevator', label: 'Elevator' },
  { value: 'structural', label: 'Structural' },
  { value: 'cleaning', label: 'Cleaning' },
  { value: 'security', label: 'Security' },
]

export const MAINTENANCE_PRIORITIES: { value: MaintenancePriority; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
]

export const MAINTENANCE_STATUSES: { value: MaintenanceStatus; label: string }[] = [
  { value: 'open', label: 'Open' },
  { value: 'assigned', label: 'Assigned' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
  { value: 'cancelled', label: 'Cancelled' },
]

export interface MaintenanceRequest {
  id: number
  organization_id: number
  building_id: number
  unit_id: number | null
  unit_number: string | null
  reported_by_user_id: number
  reported_by_name: string
  assigned_to_user_id: number | null
  assigned_to_name: string | null
  ticket_number: string
  title: string
  description: string
  category: MaintenanceCategory
  priority: MaintenancePriority
  status: MaintenanceStatus
  estimated_cost: string
  actual_cost: string
  resolution_notes: string | null
  resolved_at: string | null
  created_at: string
}

export interface BuildingFinancialSummary {
  building_id: number
  building_name: string
  currency?: string
  total_units: number
  total_published_expenses: string
  draft_expenses_count: number
  total_invoiced: string
  total_collected: string
  total_outstanding: string
  overdue_amount: string
  invoice_counts_by_status: Record<string, number>
  payment_counts_by_status: Record<string, number>
  maintenance_counts_by_status: Record<string, number>
  expenses_by_category: { category_name: string; total_amount: string }[]
}

export interface AppNotification {
  id: number
  organization_id: number
  user_id: number
  title: string
  body: string
  notification_type: string
  read: boolean
  read_at: string | null
  metadata?: Record<string, unknown>
  created_at: string
}
