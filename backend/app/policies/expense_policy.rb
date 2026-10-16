class ExpensePolicy < ApplicationPolicy
  def index?
    return true if super_admin?

    allows_building?(record.building, "expenses:read")
  end

  def show?
    return true if super_admin?
    return false unless allows_building?(record.building, "expenses:read")

    record.published? || allows_building?(record.building, "expenses:manage")
  end

  def create?
    return true if super_admin?

    allows_building?(record.building, "expenses:manage")
  end

  def update?
    return true if super_admin?

    allows_building?(record.building, "expenses:manage")
  end

  def preview?
    create?
  end

  def publish?
    return true if super_admin?

    allows_building?(record.building, "expenses:publish")
  end

  def revise?
    publish?
  end

  private

  def allows_building?(building, permission)
    return false unless super

    role = user.effective_role_for(building)
    if %w[owner tenant].include?(role)
      return user.building_memberships.active.exists?(building_id: building.id) ||
             building.units.exists?([ "owner_user_id = :uid OR tenant_user_id = :uid", { uid: user.id } ])
    end

    true
  end
end
