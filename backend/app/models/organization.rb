class Organization < ApplicationRecord
  STATUSES = %w[active suspended archived].freeze

  has_many :organization_memberships, dependent: :destroy
  has_many :users, through: :organization_memberships
  has_many :buildings, dependent: :destroy
  has_many :units, dependent: :destroy
  has_many :expense_categories, dependent: :destroy
  has_many :expenses, dependent: :destroy
  has_many :maintenance_requests, dependent: :destroy
  has_many :notifications, dependent: :destroy
  has_many :audit_logs, dependent: :destroy

  before_validation :normalize_and_generate_slug

  validates :name, presence: true, length: { minimum: 2, maximum: 120 }
  validates :slug, presence: true, uniqueness: { case_sensitive: false },
                   format: { with: /\A[a-z0-9]+(?:-[a-z0-9]+)*\z/, message: "must contain only lowercase letters, numbers, and hyphens" }
  validates :status, presence: true, inclusion: { in: STATUSES }

  scope :active, -> { where(status: "active") }

  private

  def normalize_and_generate_slug
    if slug.present?
      self.slug = slug.to_s.strip.downcase.parameterize
    elsif name.present?
      base_slug = name.to_s.parameterize
      base_slug = "org" if base_slug.blank?
      candidate = base_slug
      counter = 1
      while Organization.where.not(id: id).exists?(slug: candidate)
        counter += 1
        candidate = "#{base_slug}-#{counter}"
      end
      self.slug = candidate
    end
  end
end
