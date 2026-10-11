class ExpenseAllocation < ApplicationRecord
  belongs_to :organization
  belongs_to :expense
  belongs_to :unit

  validates :unit_id, uniqueness: { scope: :expense_id }
  validates :amount, numericality: { greater_than_or_equal_to: 0 }
  validates :share_percentage, numericality: { greater_than_or_equal_to: 0, less_than_or_equal_to: 100 }
  validates :exclusion_reason, presence: true, unless: :included?
  validate :excluded_unit_has_zero_amount

  scope :included, -> { where(included: true) }
  scope :excluded, -> { where(included: false) }

  private

  def excluded_unit_has_zero_amount
    return if included?

    if amount.present? && amount.to_d != 0
      errors.add(:amount, "must be 0.00 for excluded units")
    end
  end
end
