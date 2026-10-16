class BuildingPolicy < ApplicationPolicy
  class Scope < Scope
    def resolve
      return scope.none unless user&.active?
      return scope.all if user.super_admin?

      org_ids = user.organization_memberships.active.select(:organization_id)
      staff_org_ids = user.organization_memberships.active
                          .where(role: %w[building_admin treasurer viewer maintenance_staff])
                          .select(:organization_id)

      assigned_unit_building_ids = Unit.where(organization_id: org_ids)
                                       .where("owner_user_id = :uid OR tenant_user_id = :uid", uid: user.id)
                                       .select(:building_id)
      explicit_building_ids = user.building_memberships.active.select(:building_id)

      scope.where(organization_id: org_ids).where(
        "buildings.organization_id IN (:staff_orgs) OR buildings.id IN (:unit_bldgs) OR buildings.id IN (:explicit_bldgs)",
        staff_orgs: staff_org_ids,
        unit_bldgs: assigned_unit_building_ids,
        explicit_bldgs: explicit_building_ids
      )
    end
  end

  def index?
    return true if super_admin?

    membership_for(record.organization).present?
  end

  def show?
    return true if super_admin?
    return false unless allows_building?(record, "building:read")

    resident_has_building_access?(record)
  end

  def create?
    return true if super_admin?

    membership_for(record.organization)&.allows?("organization:update") || false
  end

  def update?
    return true if super_admin?

    allows_building?(record, "building:update")
  end

  def manage_structure?
    return true if super_admin?

    allows_building?(record, "structure:manage")
  end

  def read_units?
    return true if super_admin?
    return false unless allows_building?(record, "units:read")

    resident_has_building_access?(record)
  end

  def manage_units?
    return true if super_admin?

    allows_building?(record, "units:manage")
  end

  def read_members?
    return true if super_admin?

    allows_building?(record, "building_members:read")
  end

  def manage_members?
    return true if super_admin?

    allows_building?(record, "building_members:manage")
  end

  def read_reports?
    return true if super_admin?

    allows_building?(record, "reports:read")
  end

  private

  # Owners and tenants can only access buildings where they have an assigned unit
  # (or an explicit BuildingMembership override).
  def resident_has_building_access?(building)
    role = user.effective_role_for(building)
    return true unless %w[owner tenant].include?(role)

    user.building_memberships.active.exists?(building_id: building.id) ||
      building.units.exists?([ "owner_user_id = :uid OR tenant_user_id = :uid", { uid: user.id } ])
  end
end
