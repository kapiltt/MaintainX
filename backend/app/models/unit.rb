class Unit < ApplicationRecord
  UNIT_TYPES = %w[apartment flat room office hall parking common_facility shop other].freeze
  OCCUPANCY_STATUSES = %w[occupied vacant under_maintenance reserved].freeze

  belongs_to :organization
  belongs_to :building
  belongs_to :floor, optional: true
  belongs_to :wing, optional: true
  belongs_to :region, optional: true
  belongs_to :owner_user, class_name: "User", optional: true
  belongs_to :tenant_user, class_name: "User", optional: true

  has_many :invoices, dependent: :restrict_with_error
  has_many :expense_allocations, dependent: :restrict_with_error

  before_validation :sync_organization_from_building

  validates :unit_number, presence: true, uniqueness: { scope: :building_id, case_sensitive: false }, length: { maximum: 64 }
  validates :unit_type, presence: true, inclusion: { in: UNIT_TYPES }
  validates :occupancy_status, presence: true, inclusion: { in: OCCUPANCY_STATUSES }
  validates :area_sqft, numericality: { greater_than_or_equal_to: 0 }
  validates :occupants_count, numericality: { only_integer: true, greater_than_or_equal_to: 0 }

  validate :associations_belong_to_building

  scope :billable, -> { where(billable: true) }

  private

  def sync_organization_from_building
    self.organization_id ||= building&.organization_id
  end

  def associations_belong_to_building
    if floor.present? && floor.building_id != building_id
      errors.add(:floor_id, "must belong to the same building")
    end
    if wing.present? && wing.building_id != building_id
      errors.add(:wing_id, "must belong to the same building")
    end
    if region.present? && region.building_id != building_id
      errors.add(:region_id, "must belong to the same building")
    end
  end
end
