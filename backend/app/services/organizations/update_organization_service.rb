module Organizations
  class UpdateOrganizationService
    def initialize(organization:, params:)
      @organization = organization
      @params = params
    end

    def call
      if @organization.update(@params)
        ServiceResult.ok(@organization, status: :ok)
      else
        ServiceResult.fail(
          error_code: "validation_error",
          error_message: "Organization update failed",
          status: :unprocessable_entity,
          details: @organization.errors.messages
        )
      end
    end
  end
end
