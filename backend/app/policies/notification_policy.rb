class NotificationPolicy < ApplicationPolicy
  def index?
    active_user? && membership_for(record.organization).present?
  end

  def mark_read?
    active_user? && record.user_id == user.id && membership_for(record.organization).present?
  end
end
