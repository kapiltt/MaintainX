class ExpenseCategoryPolicy < ApplicationPolicy
  def index?
    return true if super_admin?

    membership_for(record.organization).present?
  end

  def create?
    return true if super_admin?

    membership_for(record.organization)&.allows?("expenses:manage") || false
  end
end
