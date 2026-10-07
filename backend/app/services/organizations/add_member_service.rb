module Organizations
  class AddMemberService
    def initialize(organization:, params:)
      @organization = organization
      @params = params
    end

    def call
      user = find_target_user
      unless user
        return ServiceResult.fail(
          error_code: "user_not_found",
          error_message: "User not found",
          status: :not_found
        )
      end

      unless user.active?
        return ServiceResult.fail(
          error_code: "user_inactive",
          error_message: "Cannot add an inactive user to an organization",
          status: :unprocessable_entity
        )
      end

      if @organization.organization_memberships.exists?(user_id: user.id)
        return ServiceResult.fail(
          error_code: "already_member",
          error_message: "User is already a member of this organization",
          status: :unprocessable_entity
        )
      end

      membership = @organization.organization_memberships.build(
        user: user,
        role: @params[:role],
        status: @params[:status].presence || "active",
        joined_at: Time.current
      )

      if membership.save
        ServiceResult.ok(membership, status: :created)
      else
        ServiceResult.fail(
          error_code: "validation_error",
          error_message: "Failed to add member",
          status: :unprocessable_entity,
          details: membership.errors.messages
        )
      end
    end

    private

    def find_target_user
      if @params[:user_id].present?
        User.find_by(id: @params[:user_id])
      elsif @params[:email].present?
        User.find_by(email: @params[:email].to_s.strip.downcase)
      end
    end
  end
end
