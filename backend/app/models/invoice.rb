require "bigdecimal"

class Invoice < ApplicationRecord
  BILLING_TYPES = %w[monthly one_time].freeze
  STATUSES = %w[unpaid partially_paid paid overdue void].freeze

  belongs_to :organization
  belongs_to :building
  belongs_to :unit
  belongs_to :expense, optional: true
  belongs_to :created_by_user, class_name: "User"

  has_many :invoice_line_items, dependent: :destroy
  has_many :payments, dependent: :restrict_with_error

  before_validation :sync_organization_from_building
  before_validation :initialize_balance_due, on: :create

  validates :invoice_number, presence: true, uniqueness: { scope: :organization_id }
  validates :billing_type, presence: true, inclusion: { in: BILLING_TYPES }
  validates :billing_period, presence: true, format: { with: /\A\d{4}-\d{2}\z/, message: "must be YYYY-MM" }, if: -> { billing_type == "monthly" }
  validates :title, presence: true, length: { maximum: 200 }
  validates :total_amount, presence: true, numericality: { greater_than: 0 }
  validates :paid_amount, numericality: { greater_than_or_equal_to: 0 }
  validates :balance_due, numericality: { greater_than_or_equal_to: 0 }
  validates :status, presence: true, inclusion: { in: STATUSES }
  validates :issued_on, :due_on, presence: true

  validate :associations_belong_to_building
  validate :due_on_not_before_issued_on

  def recalculate_totals!
    return if status == "void"

    verified_paid = BigDecimal(payments.where(status: "verified").sum(:amount).to_s).round(2)
    total = BigDecimal(total_amount.to_s).round(2)
    remaining = [total - verified_paid, BigDecimal("0.00")].max

    new_status = if remaining.zero?
                   "paid"
                 elsif due_on < Date.current
                   "overdue"
                 elsif verified_paid.positive?
                   "partially_paid"
                 else
                   "unpaid"
                 end

    update!(
      paid_amount: verified_paid,
      balance_due: remaining,
      status: new_status
    )
  end

  private

  def sync_organization_from_building
    self.organization_id ||= building&.organization_id
  end

  def initialize_balance_due
    self.paid_amount ||= BigDecimal("0.00")
    self.balance_due ||= total_amount
  end

  def associations_belong_to_building
    if unit.present? && unit.building_id != building_id
      errors.add(:unit_id, "must belong to the same building")
    end
    if expense.present? && expense.building_id != building_id
      errors.add(:expense_id, "must belong to the same building")
    end
  end

  def due_on_not_before_issued_on
    return unless issued_on.present? && due_on.present?

    errors.add(:due_on, "must be on or after issued_on") if due_on < issued_on
  end
end
