module Buildings
  class UpsertBuildingMembershipService
    def initialize(building:, params:)
      @building = building
      @params = params
    end

    def call
      user = find_user
      unless user
        return ServiceResult.fail(
          error_code: "user_not_found",
          error_message: "User not found",
          status: :not_found
        )
      end

      if user.role_for(@building.organization) == "building_admin"
        return ServiceResult.fail(
          error_code: "cannot_override_org_admin",
          error_message: "Organization admins cannot be overridden at the building level",
          status: :unprocessable_entity
        )
      end

      membership = @building.building_memberships.find_or_initialize_by(user: user)
      is_new = membership.new_record?
      membership.organization = @building.organization
      membership.role = @params[:role]
      membership.status = @params[:status].presence || "active"

      if membership.save
        ServiceResult.ok(membership, status: is_new ? :created : :ok)
      else
        ServiceResult.fail(
          error_code: "validation_error",
          error_message: "Failed to assign building role",
          status: :unprocessable_entity,
          details: membership.errors.messages
        )
      end
    end

    private

    def find_user
      if @params[:user_id].present?
        User.find_by(id: @params[:user_id])
      elsif @params[:email].present?
        User.find_by(email: @params[:email].to_s.strip.downcase)
      end
    end
  end
end
