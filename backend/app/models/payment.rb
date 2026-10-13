class Payment < ApplicationRecord
  PAYMENT_METHODS = %w[cash upi bank_transfer online_gateway].freeze
  STATUSES = %w[pending verified rejected reversed].freeze

  belongs_to :organization
  belongs_to :building
  belongs_to :invoice
  belongs_to :submitted_by_user, class_name: "User"
  belongs_to :verified_by_user, class_name: "User", optional: true
  belongs_to :reversed_by_user, class_name: "User", optional: true

  before_validation :sync_from_invoice
  before_destroy :prevent_destruction_of_financial_record

  validates :amount, presence: true, numericality: { greater_than: 0 }
  validates :currency, presence: true, length: { is: 3 }
  validates :payment_method, presence: true, inclusion: { in: PAYMENT_METHODS }
  validates :status, presence: true, inclusion: { in: STATUSES }
  validates :paid_on, presence: true
  validates :rejection_reason, presence: true, if: -> { status == "rejected" }
  validates :reversal_reason, presence: true, if: -> { status == "reversed" }

  def pending?
    status == "pending"
  end

  def verified?
    status == "verified"
  end

  def reversed?
    status == "reversed"
  end

  private

  def sync_from_invoice
    return unless invoice

    self.building_id ||= invoice.building_id
    self.organization_id ||= invoice.organization_id
    self.currency ||= invoice.currency
  end

  def prevent_destruction_of_financial_record
    return unless verified? || reversed?

    errors.add(:base, "Verified or reversed financial transactions cannot be deleted; use reversals")
    throw :abort
  end
end
