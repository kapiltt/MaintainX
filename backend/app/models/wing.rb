class Wing < ApplicationRecord
  belongs_to :organization
  belongs_to :building

  has_many :floors, dependent: :nullify
  has_many :units, dependent: :nullify

  before_validation :sync_organization_from_building
  before_validation :normalize_code

  validates :name, presence: true, length: { maximum: 120 }
  validates :code, presence: true, uniqueness: { scope: :building_id, case_sensitive: false }, length: { maximum: 32 }

  private

  def sync_organization_from_building
    self.organization_id ||= building&.organization_id
  end

  def normalize_code
    self.code = code.to_s.strip.upcase.gsub(/\s+/, "-") if code.present?
  end
end
