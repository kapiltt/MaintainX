class AuditLog < ApplicationRecord
  belongs_to :organization
  belongs_to :building, optional: true
  belongs_to :actor_user, class_name: "User", optional: true

  validates :action, presence: true
  validates :auditable_type, presence: true
  validates :auditable_id, presence: true
  validates :created_at, presence: true

  before_update { raise ActiveRecord::ReadOnlyRecord, "Audit logs are immutable" }
  before_destroy { raise ActiveRecord::ReadOnlyRecord, "Audit logs cannot be deleted" }
end
