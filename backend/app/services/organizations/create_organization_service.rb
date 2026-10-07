module Organizations
  class CreateOrganizationService
    def initialize(creator:, params:)
      @creator = creator
      @params = params
    end

    def call
      organization = nil

      ActiveRecord::Base.transaction do
        organization = Organization.new(
          name: @params[:name],
          slug: @params[:slug],
          status: @params[:status].presence || "active"
        )

        unless organization.save
          return ServiceResult.fail(
            error_code: "validation_error",
            error_message: "Organization creation failed",
            status: :unprocessable_entity,
            details: organization.errors.messages
          )
        end

        membership = organization.organization_memberships.build(
          user: @creator,
          role: "building_admin",
          status: "active",
          joined_at: Time.current
        )

        unless membership.save
          return ServiceResult.fail(
            error_code: "membership_error",
            error_message: "Failed to assign creator membership",
            status: :unprocessable_entity,
            details: membership.errors.messages
          )
        end
      end

      ServiceResult.ok(organization, status: :created)
    end
  end
end
