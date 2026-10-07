class OrganizationPolicy < ApplicationPolicy
  class Scope < Scope
    def resolve
      return scope.none unless user&.active?
      return scope.all if user.super_admin?

      scope.joins(:organization_memberships)
           .where(organization_memberships: { user_id: user.id, status: "active" })
           .distinct
    end
  end

  def index?
    active_user?
  end

  def show?
    return true if super_admin?

    membership_for(record)&.allows?("organization:read") || false
  end

  def create?
    active_user?
  end

  def update?
    return true if super_admin?

    membership_for(record)&.allows?("organization:update") || false
  end
end
