module Buildings
  class CreateBuildingService
    def initialize(organization:, params:)
      @organization = organization
      @params = params
    end

    def call
      building = @organization.buildings.build(@params)

      if building.save
        ServiceResult.ok(building, status: :created)
      else
        ServiceResult.fail(
          error_code: "validation_error",
          error_message: "Building creation failed",
          status: :unprocessable_entity,
          details: building.errors.messages
        )
      end
    end
  end
end
