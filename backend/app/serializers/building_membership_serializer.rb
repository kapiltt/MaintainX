class BuildingMembershipSerializer
  def initialize(membership)
    @membership = membership
  end

  def as_json(*)
    {
      id: @membership.id,
      organization_id: @membership.organization_id,
      building_id: @membership.building_id,
      user_id: @membership.user_id,
      role: @membership.role,
      role_label: @membership.role_label,
      status: @membership.status,
      created_at: @membership.created_at,
      updated_at: @membership.updated_at,
      user: {
        id: @membership.user.id,
        first_name: @membership.user.first_name,
        last_name: @membership.user.last_name,
        full_name: @membership.user.full_name,
        email: @membership.user.email
      }
    }
  end
end
