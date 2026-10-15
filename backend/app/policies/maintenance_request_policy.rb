class MaintenanceRequestPolicy < ApplicationPolicy
  class Scope < Scope
    def initialize(user, scope, building:)
      super(user, scope)
      @building = building
    end

    def resolve
      return scope.none unless user&.active? && @building
      return scope.all if user.super_admin?

      role = user.effective_role_for(@building)
      return scope.none if role.blank?

      if %w[building_admin treasurer viewer maintenance_staff].include?(role)
        scope.all
      elsif %w[owner tenant].include?(role)
        scope.left_joins(:unit).where(
          "maintenance_requests.reported_by_user_id = :uid OR units.owner_user_id = :uid OR units.tenant_user_id = :uid",
          uid: user.id
        )
      else
        scope.none
      end
    end
  end

  def index?
    return true if super_admin?

    allows_building?(record.building, "maintenance:read")
  end

  def create?
    return true if super_admin?

    allows_building?(record.building, "maintenance:create")
  end

  def update?
    return true if super_admin?

    allows_building?(record.building, "maintenance:manage")
  end

  def assign?
    return true if super_admin?

    allows_building?(record.building, "maintenance:assign")
  end

end
