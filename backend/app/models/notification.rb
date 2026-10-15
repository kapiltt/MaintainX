class Notification < ApplicationRecord
  TYPES = %w[maintenance billing payment expense system info].freeze

  belongs_to :organization
  belongs_to :user

  validates :title, presence: true, length: { maximum: 200 }
  validates :body, presence: true
  validates :notification_type, presence: true, inclusion: { in: TYPES }

  scope :unread, -> { where(read_at: nil) }

  def read?
    read_at.present?
  end

  def mark_as_read!
    update!(read_at: Time.current) if read_at.nil?
  end
end
