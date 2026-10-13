class PaymentPolicy < ApplicationPolicy
  def index?
    return true if super_admin?

    allows_building?(record.building, "payments:read")
  end

  def create?
    return true if super_admin?
    return false unless allows_building?(record.building, "payments:submit")

    role = user.effective_role_for(record.building)
    return true if %w[building_admin treasurer].include?(role)

    record.invoice.unit.owner_user_id == user.id || record.invoice.unit.tenant_user_id == user.id
  end

  def verify?
    return true if super_admin?

    allows_building?(record.building, "payments:verify")
  end

  def reject?
    verify?
  end

  def reverse?
    verify?
  end

end
