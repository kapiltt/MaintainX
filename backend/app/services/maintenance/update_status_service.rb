module Maintenance
  class UpdateStatusService
    VALID_TRANSITIONS = {
      "open" => %w[open assigned in_progress cancelled],
      "assigned" => %w[assigned in_progress resolved cancelled],
      "in_progress" => %w[in_progress assigned resolved cancelled],
      "resolved" => %w[resolved closed in_progress],
      "closed" => %w[closed],
      "cancelled" => %w[cancelled]
    }.freeze

    def initialize(maintenance_request:, actor:, params:)
      @request = maintenance_request
      @actor = actor
      @params = params
    end

    def call
      ActiveRecord::Base.transaction do
        previous_status = @request.status
        target_status = @params[:status].presence || previous_status
        allowed = VALID_TRANSITIONS.fetch(previous_status, [])
        unless allowed.include?(target_status)
          return ServiceResult.fail(
            error_code: "invalid_status_transition",
            error_message: "Cannot transition work order from #{previous_status} to #{target_status}",
            status: :unprocessable_entity
          )
        end

        @request.assign_attributes(@params)
        if @request.status == "resolved" && @request.resolved_at.nil?
          @request.resolved_at = Time.current
        elsif previous_status == "resolved" && @request.status == "in_progress"
          @request.resolved_at = nil
        end

        unless @request.save
          return ServiceResult.fail(
            error_code: "validation_error",
            error_message: "Failed to update work order",
            status: :unprocessable_entity,
            details: @request.errors.messages
          )
        end

        Audit::RecordLogService.record!(
          organization: @request.organization,
          building: @request.building,
          actor: @actor,
          action: "work_order.updated",
          auditable: @request,
          metadata: { from_status: previous_status, to_status: @request.status }
        )
      end

      if @request.reported_by_user_id != @actor.id
        Notifications::DispatchNotificationJob.perform_later(
          organization_id: @request.organization_id,
          user_id: @request.reported_by_user_id,
          title: "Ticket #{@request.ticket_number} updated",
          body: "Status is now #{@request.status.humanize}.",
          notification_type: "maintenance",
          metadata: { maintenance_request_id: @request.id, building_id: @request.building_id }
        )
      end

      ServiceResult.ok(@request.reload, status: :ok)
    end
  end
end
