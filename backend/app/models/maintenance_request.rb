class MaintenanceRequest < ApplicationRecord
  CATEGORIES = %w[plumbing electrical hvac structural cleaning security elevator general].freeze
  PRIORITIES = %w[low medium high urgent].freeze
  STATUSES = %w[open assigned in_progress resolved closed cancelled].freeze

  belongs_to :organization
  belongs_to :building
  belongs_to :unit, optional: true
  belongs_to :reported_by_user, class_name: "User"
  belongs_to :assigned_to_user, class_name: "User", optional: true

  before_validation :sync_organization_from_building

  validates :ticket_number, presence: true, uniqueness: { scope: :organization_id }
  validates :title, presence: true, length: { minimum: 2, maximum: 200 }
  validates :description, presence: true
  validates :category, presence: true, inclusion: { in: CATEGORIES }
  validates :priority, presence: true, inclusion: { in: PRIORITIES }
  validates :status, presence: true, inclusion: { in: STATUSES }
  validates :estimated_cost, :actual_cost, numericality: { greater_than_or_equal_to: 0 }

  validate :unit_belongs_to_building

  private

  def sync_organization_from_building
    self.organization_id ||= building&.organization_id
  end

  def unit_belongs_to_building
    return unless unit.present? && unit.building_id != building_id

    errors.add(:unit_id, "must belong to the same building")
  end
end
