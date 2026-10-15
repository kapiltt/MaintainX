module Maintenance
  class CreateRequestService
    def initialize(building:, reporter:, params:)
      @building = building
      @reporter = reporter
      @params = params
    end

    def call
      request = nil
      reporter_role = @reporter.effective_role_for(@building)
      is_resident = %w[owner tenant].include?(reporter_role)
      unit_id = @params[:unit_id].presence

      if is_resident && unit_id.present?
        unit = @building.units.find_by(id: unit_id)
        unless unit && (unit.owner_user_id == @reporter.id || unit.tenant_user_id == @reporter.id)
          return ServiceResult.fail(
            error_code: "forbidden_unit",
            error_message: "You can only report maintenance requests for your assigned unit",
            status: :forbidden
          )
        end
      end

      estimated_cost = is_resident ? 0 : (@params[:estimated_cost].presence || 0)

      ActiveRecord::Base.transaction do
        request = @building.maintenance_requests.build(
          organization: @building.organization,
          reported_by_user: @reporter,
          ticket_number: "WO-#{@building.code}-#{Time.current.strftime('%Y%m%d')}-#{SecureRandom.hex(2).upcase}",
          title: @params[:title],
          description: @params[:description],
          category: @params[:category].presence || "general",
          priority: @params[:priority].presence || "medium",
          unit_id: unit_id,
          estimated_cost: estimated_cost,
          status: "open"
        )

        unless request.save
          return ServiceResult.fail(
            error_code: "validation_error",
            error_message: "Maintenance request creation failed",
            status: :unprocessable_entity,
            details: request.errors.messages
          )
        end

        Audit::RecordLogService.record!(
          organization: @building.organization,
          building: @building,
          actor: @reporter,
          action: "maintenance_request.created",
          auditable: request,
          metadata: { ticket_number: request.ticket_number, priority: request.priority }
        )
      end

      staff_ids = Notifications::Dispatcher.building_role_user_ids(
        building: @building,
        roles: %w[building_admin maintenance_staff],
        exclude_user_id: @reporter.id
      )
      Notifications::Dispatcher.notify_users(
        organization_id: @building.organization_id,
        user_ids: staff_ids,
        title: "New Maintenance Request: #{request.ticket_number}",
        body: "#{request.title} (#{request.priority} priority) reported in #{@building.name}.",
        notification_type: "maintenance",
        metadata: { maintenance_request_id: request.id, building_id: @building.id }
      )

      ServiceResult.ok(request, status: :created)
    end
  end
end
