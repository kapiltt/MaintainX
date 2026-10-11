class Expense < ApplicationRecord
  ALLOCATION_METHODS = %w[
    equal
    area_based
    person_based
    floor_based
    region_based
    selected_units
    custom_percentage
    usage_based
  ].freeze

  STATUSES = %w[draft published cancelled].freeze

  belongs_to :organization
  belongs_to :building
  belongs_to :expense_category
  belongs_to :created_by_user, class_name: "User"
  belongs_to :published_by_user, class_name: "User", optional: true

  has_many :expense_allocations, dependent: :destroy

  before_validation :sync_organization_from_building

  validates :title, presence: true, length: { minimum: 2, maximum: 200 }
  validates :amount, presence: true, numericality: { greater_than: 0 }
  validates :currency, presence: true, length: { is: 3 }
  validates :expense_date, presence: true
  validates :allocation_method, presence: true, inclusion: { in: ALLOCATION_METHODS }
  validates :status, presence: true, inclusion: { in: STATUSES }

  validate :associations_belong_to_organization
  validate :immutable_when_published, on: :update

  scope :published, -> { where(status: "published") }
  scope :draft, -> { where(status: "draft") }

  def draft?
    status == "draft"
  end

  def published?
    status == "published"
  end

  private

  def sync_organization_from_building
    self.organization_id ||= building&.organization_id
  end

  def associations_belong_to_organization
    if building.present? && building.organization_id != organization_id
      errors.add(:building_id, "must belong to the organization")
    end
    if expense_category.present? && expense_category.organization_id != organization_id
      errors.add(:expense_category_id, "must belong to the organization")
    end
  end

  def immutable_when_published
    return unless status_was == "published"

    protected_fields = %w[amount allocation_method allocation_config building_id expense_category_id expense_date]
    if (changed & protected_fields).any?
      errors.add(:base, "Published expenses cannot be modified")
    end
  end
end
