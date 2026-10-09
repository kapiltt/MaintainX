module Buildings
  class UpdateUnitService
    def initialize(unit:, params:)
      @unit = unit
      @building = unit.building
      @params = params
    end

    def call
      ActiveRecord::Base.transaction do
        @unit.assign_attributes(@params)

        unless validate_assigned_users(@unit)
          return ServiceResult.fail(
            error_code: "validation_error",
            error_message: "Assigned owner or tenant must be an active member of the organization",
            status: :unprocessable_entity,
            details: @unit.errors.messages
          )
        end

        unless @unit.save
          return ServiceResult.fail(
            error_code: "validation_error",
            error_message: "Unit update failed",
            status: :unprocessable_entity,
            details: @unit.errors.messages
          )
        end

        total = @building.units.sum(:area_sqft)
        @building.update!(total_area_sqft: total)
      end

      ServiceResult.ok(@unit, status: :ok)
    end

    private

    def validate_assigned_users(unit)
      org_id = @building.organization_id
      if unit.owner_user_id.present? && !OrganizationMembership.active.exists?(organization_id: org_id, user_id: unit.owner_user_id)
        unit.errors.add(:owner_user_id, "must be an active member of the organization")
      end
      if unit.tenant_user_id.present? && !OrganizationMembership.active.exists?(organization_id: org_id, user_id: unit.tenant_user_id)
        unit.errors.add(:tenant_user_id, "must be an active member of the organization")
      end
      unit.errors.empty?
    end
  end
end
