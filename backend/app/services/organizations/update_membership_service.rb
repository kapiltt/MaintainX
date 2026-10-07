module Organizations
  class UpdateMembershipService
    def initialize(membership:, params:)
      @membership = membership
      @params = params
    end

    def call
      ActiveRecord::Base.transaction do
        if demoting_last_admin?
          return ServiceResult.fail(
            error_code: "last_admin_protected",
            error_message: "Cannot remove or demote the last active Building Admin",
            status: :unprocessable_entity
          )
        end

        if @membership.update(@params)
          ServiceResult.ok(@membership, status: :ok)
        else
          ServiceResult.fail(
            error_code: "validation_error",
            error_message: "Failed to update membership",
            status: :unprocessable_entity,
            details: @membership.errors.messages
          )
        end
      end
    end

    private

    def demoting_last_admin?
      return false unless @membership.role == "building_admin" && @membership.status == "active"

      new_role = @params[:role].presence || @membership.role
      new_status = @params[:status].presence || @membership.status
      return false if new_role == "building_admin" && new_status == "active"

      active_admin_count = @membership.organization.organization_memberships
                                      .where(role: "building_admin", status: "active")
                                      .count
      active_admin_count <= 1
    end
  end
end
