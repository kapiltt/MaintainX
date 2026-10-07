class OrganizationMembershipPolicy < ApplicationPolicy
  class Scope < Scope
    def resolve
      return scope.none unless user&.active?
      return scope.all if user.super_admin?

      scope.where(organization_id: user.organization_memberships.active.select(:organization_id))
    end
  end

  def index?
    return true if super_admin?

    membership_for(record.organization)&.allows?("members:read") || false
  end

  def create?
    return true if super_admin?

    membership_for(record.organization)&.allows?("members:create") || false
  end

  def update?
    return true if super_admin?

    membership_for(record.organization)&.allows?("members:update") || false
  end
end
