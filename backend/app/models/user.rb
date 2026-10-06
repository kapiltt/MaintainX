class User < ApplicationRecord
  devise :database_authenticatable, :registerable, :recoverable, :validatable

  has_many :organization_memberships, dependent: :destroy
  has_many :organizations, through: :organization_memberships
  has_many :building_memberships, dependent: :destroy
  has_many :refresh_tokens, dependent: :destroy

  before_validation :normalize_email

  validates :first_name, presence: true, length: { maximum: 100 }
  validates :last_name, presence: true, length: { maximum: 100 }
  validates :email, presence: true, uniqueness: { case_sensitive: false }

  scope :active, -> { where(active: true) }

  def full_name
    "#{first_name} #{last_name}".strip
  end

  def active_for_authentication?
    super && active?
  end

  def membership_for(organization)
    return nil unless organization

    organization_memberships.find_by(organization_id: organization.id, status: "active")
  end

  def role_for(organization)
    membership_for(organization)&.role
  end

  def building_membership_for(building)
    return nil unless building

    building_memberships.find_by(building_id: building.id, status: "active")
  end

  # Effective role in a building: explicit active BuildingMembership overrides
  # OrganizationMembership role, except an org-level building_admin cannot be demoted.
  def effective_role_for(building)
    return nil unless building

    org_role = role_for(building.organization)
    return nil unless org_role
    return "building_admin" if org_role == "building_admin"

    building_membership_for(building)&.role || org_role
  end

  private

  def normalize_email
    self.email = email.to_s.strip.downcase
  end
end
