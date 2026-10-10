import type { OrganizationRole } from './organization'

export type BuildingType = 'residential' | 'commercial' | 'mixed_use' | 'industrial'
export type BuildingStatus = 'active' | 'under_maintenance' | 'inactive'
export type UnitType =
  | 'apartment'
  | 'flat'
  | 'room'
  | 'office'
  | 'hall'
  | 'parking'
  | 'common_facility'
  | 'shop'
  | 'other'
export type OccupancyStatus = 'occupied' | 'vacant' | 'under_maintenance' | 'reserved'

export const BUILDING_TYPES: { value: BuildingType; label: string }[] = [
  { value: 'residential', label: 'Residential' },
  { value: 'commercial', label: 'Commercial' },
  { value: 'mixed_use', label: 'Mixed Use' },
  { value: 'industrial', label: 'Industrial' },
]

export const UNIT_TYPES: { value: UnitType; label: string }[] = [
  { value: 'flat', label: 'Flat' },
  { value: 'apartment', label: 'Apartment' },
  { value: 'room', label: 'Room' },
  { value: 'hall', label: 'Hall' },
  { value: 'office', label: 'Office' },
  { value: 'shop', label: 'Shop / Retail' },
  { value: 'parking', label: 'Parking' },
  { value: 'common_facility', label: 'Common Facility' },
  { value: 'other', label: 'Other' },
]

export const OCCUPANCY_STATUSES: { value: OccupancyStatus; label: string }[] = [
  { value: 'occupied', label: 'Occupied' },
  { value: 'vacant', label: 'Vacant' },
  { value: 'under_maintenance', label: 'Under Maintenance' },
  { value: 'reserved', label: 'Reserved' },
]

export interface Building {
  id: number
  organization_id: number
  name: string
  code: string
  building_type: BuildingType
  status: BuildingStatus
  address_line_1: string | null
  address_line_2: string | null
  city: string | null
  state: string | null
  postal_code: string | null
  country: string | null
  total_area_sqft: string
  effective_user_role?: OrganizationRole | null
  effective_user_role_label?: string | null
  created_at: string
  updated_at: string
}

export interface Region {
  id: number
  organization_id: number
  building_id: number
  name: string
  code: string
  description: string | null
}

export interface Wing {
  id: number
  organization_id: number
  building_id: number
  name: string
  code: string
}

export interface Floor {
  id: number
  organization_id: number
  building_id: number
  wing_id: number | null
  name: string
  floor_number: number
}

export interface BuildingStructure {
  regions: Region[]
  wings: Wing[]
  floors: Floor[]
}

export interface UnitExpenseAllocation {
  id: number
  expense_id: number
  expense_title: string
  category_name: string
  expense_date: string
  allocation_method: string
  expense_total_amount: string
  currency: string
  included: boolean
  exclusion_reason: string | null
  share_percentage: string
  amount: string
}

export interface Unit {
  id: number
  organization_id: number
  building_id: number
  floor_id: number | null
  floor_name?: string | null
  floor_number?: number | null
  wing_id: number | null
  wing_name?: string | null
  region_id: number | null
  region_name?: string | null
  owner_user_id: number | null
  owner_user?: { id: number; full_name: string; email: string } | null
  tenant_user_id: number | null
  tenant_user?: { id: number; full_name: string; email: string } | null
  unit_number: string
  unit_type: UnitType
  area_sqft: string
  occupants_count?: number
  occupancy_status: OccupancyStatus
  billable: boolean
  description: string | null
  currency?: string
  total_allocated_expenses?: string
  expense_allocations?: UnitExpenseAllocation[]
}

export interface BuildingMember {
  id: number
  organization_id: number
  building_id: number
  user_id: number
  role: OrganizationRole
  role_label: string
  status: 'active' | 'suspended'
  user: {
    id: number
    first_name: string
    last_name: string
    full_name: string
    email: string
  }
}
