class InvoicePolicy < ApplicationPolicy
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

      if %w[building_admin treasurer viewer].include?(role)
        scope.all
      elsif %w[owner tenant].include?(role)
        scope.joins(:unit).where("units.owner_user_id = :uid OR units.tenant_user_id = :uid", uid: user.id)
      else
        scope.none
      end
    end
  end

  def index?
    return true if super_admin?

    allows_building?(record.building, "invoices:read")
  end

  def show?
    return true if super_admin?
    return false unless allows_building?(record.building, "invoices:read")

    role = user.effective_role_for(record.building)
    return true if %w[building_admin treasurer viewer].include?(role)

    record.unit.owner_user_id == user.id || record.unit.tenant_user_id == user.id
  end

  def create?
    return true if super_admin?

    allows_building?(record.building, "invoices:manage")
  end

  def generate_from_expense?
    create?
  end

end
