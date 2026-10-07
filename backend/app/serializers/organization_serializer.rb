class OrganizationSerializer
  def initialize(organization, current_user: nil)
    @organization = organization
    @current_user = current_user
  end

  def as_json(*)
    payload = {
      id: @organization.id,
      name: @organization.name,
      slug: @organization.slug,
      status: @organization.status,
      created_at: @organization.created_at,
      updated_at: @organization.updated_at
    }

    if @current_user
      membership = @current_user.membership_for(@organization)
      payload[:current_user_role] = membership&.role
      payload[:current_user_role_label] = membership&.role_label
    end

    payload
  end
end
