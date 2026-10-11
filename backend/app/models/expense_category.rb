class ExpenseCategory < ApplicationRecord
  belongs_to :organization
  has_many :expenses, dependent: :restrict_with_error

  before_validation :normalize_code

  validates :name, presence: true, length: { maximum: 100 }
  validates :code, presence: true, uniqueness: { scope: :organization_id, case_sensitive: false }, length: { maximum: 32 }

  scope :active, -> { where(active: true) }

  private

  def normalize_code
    if code.present?
      self.code = code.to_s.strip.upcase.gsub(/\s+/, "_")
    elsif name.present?
      self.code = name.to_s.parameterize.upcase.gsub("-", "_").slice(0, 32)
    end
  end
end
