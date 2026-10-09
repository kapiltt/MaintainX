class Building < ApplicationRecord
  BUILDING_TYPES = %w[residential commercial mixed_use industrial].freeze
  STATUSES = %w[active under_maintenance inactive].freeze

  belongs_to :organization

  has_many :regions, dependent: :destroy
  has_many :wings, dependent: :destroy
  has_many :floors, dependent: :destroy
  has_many :units, dependent: :destroy
  has_many :expenses, dependent: :destroy
  has_many :invoices, dependent: :destroy
  has_many :payments, dependent: :destroy
  has_many :maintenance_requests, dependent: :destroy
  has_many :audit_logs, dependent: :nullify
  has_many :building_memberships, dependent: :destroy
  has_many :users, through: :building_memberships

  before_validation :normalize_code

  validates :name, presence: true, length: { minimum: 2, maximum: 150 }
  validates :code, presence: true, uniqueness: { scope: :organization_id, case_sensitive: false }, length: { maximum: 32 }
  validates :building_type, presence: true, inclusion: { in: BUILDING_TYPES }
  validates :status, presence: true, inclusion: { in: STATUSES }
  validates :total_area_sqft, numericality: { greater_than_or_equal_to: 0 }

  scope :active, -> { where(status: "active") }

  private

  def normalize_code
    if code.present?
      self.code = code.to_s.strip.upcase.gsub(/\s+/, "-")
    elsif name.present?
      base = name.to_s.parameterize.upcase.slice(0, 12)
      base = "BLDG" if base.blank?
      candidate = base
      counter = 1
      while organization_id.present? && Building.where(organization_id: organization_id).where.not(id: id).exists?(code: candidate)
        counter += 1
        candidate = "#{base}-#{counter}"
      end
      self.code = candidate
    end
  end
end
