class Floor < ApplicationRecord
  belongs_to :organization
  belongs_to :building
  belongs_to :wing, optional: true

  has_many :units, dependent: :nullify

  before_validation :sync_organization_from_building

  validates :name, presence: true, length: { maximum: 120 }
  validates :floor_number, presence: true, numericality: { only_integer: true }
  validates :floor_number, uniqueness: { scope: %i[building_id wing_id], message: "already exists for this building/wing" }
  validate :wing_belongs_to_building

  private

  def sync_organization_from_building
    self.organization_id ||= building&.organization_id
  end

  def wing_belongs_to_building
    return unless wing_id.present? && wing.present? && wing.building_id != building_id

    errors.add(:wing_id, "must belong to the same building")
  end
end
