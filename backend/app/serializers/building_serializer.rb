class BuildingSerializer
  def initialize(building, current_user: nil)
    @building = building
    @current_user = current_user
  end

  def as_json(*)
    payload = {
      id: @building.id,
      organization_id: @building.organization_id,
      name: @building.name,
      code: @building.code,
      building_type: @building.building_type,
      status: @building.status,
      address_line_1: @building.address_line_1,
      address_line_2: @building.address_line_2,
      city: @building.city,
      state: @building.state,
      postal_code: @building.postal_code,
      country: @building.country,
      total_area_sqft: @building.total_area_sqft.to_s("F"),
      created_at: @building.created_at,
      updated_at: @building.updated_at
    }

    if @current_user
      role = @current_user.effective_role_for(@building)
      payload[:effective_user_role] = role
      payload[:effective_user_role_label] = role ? (OrganizationMembership::ROLE_LABELS[role] || role.humanize) : nil
    end

    payload
  end
end
