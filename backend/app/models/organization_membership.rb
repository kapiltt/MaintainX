class OrganizationMembership < ApplicationRecord
  ROLES = %w[
    building_admin
    treasurer
    owner
    tenant
    viewer
    maintenance_staff
  ].freeze

  ROLE_LABELS = {
    "building_admin" => "Building Admin / Secretary",
    "treasurer" => "Treasurer",
    "owner" => "Owner",
    "tenant" => "Tenant",
    "viewer" => "Viewer / Auditor",
    "maintenance_staff" => "Maintenance Staff"
  }.freeze

  STATUSES = %w[active invited suspended].freeze

  # Extensible permission matrix for Phase 1+ granular RBAC
  ROLE_PERMISSIONS = {
    "building_admin" => %w[
      organization:read organization:update
      members:read members:create members:update
      expenses:read expenses:manage expenses:publish
      invoices:read invoices:manage
      payments:read payments:submit payments:verify
      maintenance:read maintenance:create maintenance:manage maintenance:assign
      reports:read
    ],
    "treasurer" => %w[
      organization:read
      members:read
      expenses:read expenses:manage expenses:publish
      invoices:read invoices:manage
      payments:read payments:submit payments:verify
      maintenance:read maintenance:create
      reports:read
    ],
    "owner" => %w[
      organization:read
      members:read
      expenses:read
      invoices:read
      payments:read payments:submit
      maintenance:read maintenance:create
    ],
    "tenant" => %w[
      organization:read
      invoices:read
      payments:read payments:submit
      maintenance:read maintenance:create
    ],
    "viewer" => %w[
      organization:read
      members:read
      expenses:read
      invoices:read
      payments:read
      maintenance:read
      reports:read
    ],
    "maintenance_staff" => %w[
      organization:read
      maintenance:read maintenance:manage
    ]
  }.freeze

  belongs_to :user
  belongs_to :organization

  validates :role, presence: true, inclusion: { in: ROLES }
  validates :status, presence: true, inclusion: { in: STATUSES }
  validates :user_id, uniqueness: { scope: :organization_id, message: "is already a member of this organization" }

  scope :active, -> { where(status: "active") }

  def role_label
    ROLE_LABELS[role] || role.humanize
  end

  def active?
    status == "active"
  end

  def allows?(permission)
    return false unless active?

    ROLE_PERMISSIONS.fetch(role, []).include?(permission.to_s)
  end
end
