class BuildingMembership < ApplicationRecord
  ROLES = OrganizationMembership::ROLES
  STATUSES = %w[active suspended].freeze

  ROLE_PERMISSIONS = {
    "building_admin" => %w[
      building:read building:update
      structure:read structure:manage
      units:read units:manage
      building_members:read building_members:manage
      expenses:read expenses:manage expenses:publish
      invoices:read invoices:manage
      payments:read payments:submit payments:verify
      maintenance:read maintenance:create maintenance:manage maintenance:assign
      reports:read
    ],
    "treasurer" => %w[
      building:read
      structure:read
      units:read
      building_members:read
      expenses:read expenses:manage expenses:publish
      invoices:read invoices:manage
      payments:read payments:submit payments:verify
      maintenance:read maintenance:create
      reports:read
    ],
    "owner" => %w[
      building:read
      structure:read
      units:read
      building_members:read
      expenses:read
      invoices:read
      payments:read payments:submit
      maintenance:read maintenance:create
    ],
    "tenant" => %w[
      building:read
      structure:read
      units:read
      invoices:read
      payments:read payments:submit
      maintenance:read maintenance:create
    ],
    "viewer" => %w[
      building:read
      structure:read
      units:read
      building_members:read
      expenses:read
      invoices:read
      payments:read
      maintenance:read
      reports:read
    ],
    "maintenance_staff" => %w[
      building:read
      structure:read
      units:read
      maintenance:read maintenance:manage
    ]
  }.freeze

  belongs_to :organization
  belongs_to :building
  belongs_to :user

  before_validation :sync_organization_from_building

  validates :role, presence: true, inclusion: { in: ROLES }
  validates :status, presence: true, inclusion: { in: STATUSES }
  validates :user_id, uniqueness: { scope: :building_id, message: "already has a role override in this building" }
  validate :user_belongs_to_organization

  scope :active, -> { where(status: "active") }

  def active?
    status == "active"
  end

  def role_label
    OrganizationMembership::ROLE_LABELS[role] || role.humanize
  end

  def allows?(permission)
    return false unless active?

    ROLE_PERMISSIONS.fetch(role, []).include?(permission.to_s)
  end

  private

  def sync_organization_from_building
    self.organization_id ||= building&.organization_id
  end

  def user_belongs_to_organization
    return unless user && organization

    unless user.organization_memberships.active.exists?(organization_id: organization_id)
      errors.add(:user_id, "must be an active member of the organization")
    end
  end
end
