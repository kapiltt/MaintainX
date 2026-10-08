export type OrganizationRole =
  | 'building_admin'
  | 'treasurer'
  | 'owner'
  | 'tenant'
  | 'viewer'
  | 'maintenance_staff'

export const ORGANIZATION_ROLES: { value: OrganizationRole; label: string }[] = [
  { value: 'building_admin', label: 'Building Admin / Secretary' },
  { value: 'treasurer', label: 'Treasurer' },
  { value: 'owner', label: 'Owner' },
  { value: 'tenant', label: 'Tenant' },
  { value: 'viewer', label: 'Viewer / Auditor' },
  { value: 'maintenance_staff', label: 'Maintenance Staff' },
]

export const ROLE_LABELS: Record<OrganizationRole, string> = {
  building_admin: 'Building Admin / Secretary',
  treasurer: 'Treasurer',
  owner: 'Owner',
  tenant: 'Tenant',
  viewer: 'Viewer / Auditor',
  maintenance_staff: 'Maintenance Staff',
}

export interface Organization {
  id: number
  name: string
  slug: string
  status: 'active' | 'suspended' | 'archived'
  current_user_role?: OrganizationRole | null
  current_user_role_label?: string | null
  created_at: string
  updated_at: string
}

export interface OrganizationMember {
  id: number
  user_id: number
  organization_id: number
  role: OrganizationRole
  role_label: string
  status: 'active' | 'invited' | 'suspended'
  joined_at: string | null
  created_at: string
  updated_at: string
  user: {
    id: number
    first_name: string
    last_name: string
    full_name: string
    email: string
    active: boolean
  }
}

export interface CreateOrganizationInput {
  name: string
  slug?: string
}

export interface UpdateOrganizationInput {
  name?: string
  slug?: string
  status?: 'active' | 'suspended' | 'archived'
}

export interface AddMemberInput {
  email: string
  role: OrganizationRole
}

export interface UpdateMemberInput {
  role?: OrganizationRole
  status?: 'active' | 'invited' | 'suspended'
}
