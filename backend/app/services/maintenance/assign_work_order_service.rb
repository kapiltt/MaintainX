module Maintenance
  class AssignWorkOrderService
    def initialize(maintenance_request:, actor:, assignee_id:)
      @request = maintenance_request
      @actor = actor
      @assignee_id = assignee_id
    end

    def call
      assignee = User.find_by(id: @assignee_id)
      assignee_role = assignee&.effective_role_for(@request.building)
      unless assignee && %w[building_admin maintenance_staff].include?(assignee_role)
        return ServiceResult.fail(
          error_code: "invalid_assignee",
          error_message: "Assignee must be a building admin or maintenance staff member",
          status: :unprocessable_entity
        )
      end

      ActiveRecord::Base.transaction do
        new_status = @request.status == "open" ? "assigned" : @request.status
        @request.update!(assigned_to_user: assignee, status: new_status)

        Audit::RecordLogService.record!(
          organization: @request.organization,
          building: @request.building,
          actor: @actor,
          action: "work_order.assigned",
          auditable: @request,
          metadata: { assigned_to_user_id: assignee.id, ticket_number: @request.ticket_number }
        )
      end

      Notifications::DispatchNotificationJob.perform_later(
        organization_id: @request.organization_id,
        user_id: assignee.id,
        title: "Work Order Assigned: #{@request.ticket_number}",
        body: "You have been assigned to '#{@request.title}' (#{@request.priority} priority).",
        notification_type: "maintenance",
        metadata: { maintenance_request_id: @request.id, building_id: @request.building_id }
      )

      ServiceResult.ok(@request.reload, status: :ok)
    end
  end
end
