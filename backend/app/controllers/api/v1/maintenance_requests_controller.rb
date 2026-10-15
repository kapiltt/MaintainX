module Api
  module V1
    class MaintenanceRequestsController < ApplicationController
      before_action :authenticate_user!
      before_action :set_organization
      before_action :set_building
      before_action :set_request, only: %i[update assign]

      def index
        authorize MaintenanceRequest.new(organization: @organization, building: @building), :index?
        requests = MaintenanceRequestPolicy::Scope.new(current_user, @building.maintenance_requests, building: @building)
                                                  .resolve
                                                  .includes(:unit, :reported_by_user, :assigned_to_user)
                                                  .order(created_at: :desc)
        requests = requests.where(status: params[:status]) if params[:status].present?
        requests = requests.where(priority: params[:priority]) if params[:priority].present?

        render_success(requests.map { |r| MaintenanceRequestSerializer.new(r).as_json })
      end

      def create
        authorize MaintenanceRequest.new(organization: @organization, building: @building), :create?
        result = Maintenance::CreateRequestService.new(
          building: @building,
          reporter: current_user,
          params: create_params
        ).call

        render_service_result(result, serializer: ->(r) { MaintenanceRequestSerializer.new(r).as_json })
      end

      def update
        authorize @maintenance_request, :update?
        result = Maintenance::UpdateStatusService.new(
          maintenance_request: @maintenance_request,
          actor: current_user,
          params: update_params
        ).call

        render_service_result(result, serializer: ->(r) { MaintenanceRequestSerializer.new(r).as_json })
      end

      def assign
        authorize @maintenance_request, :assign?
        result = Maintenance::AssignWorkOrderService.new(
          maintenance_request: @maintenance_request,
          actor: current_user,
          assignee_id: params[:assigned_to_user_id]
        ).call

        render_service_result(result, serializer: ->(r) { MaintenanceRequestSerializer.new(r).as_json })
      end

      private

      def set_organization
        @organization = Organization.find(params[:organization_id])
      end

      def set_building
        @building = @organization.buildings.find(params[:building_id])
      end

      def set_request
        @maintenance_request = @building.maintenance_requests.find(params[:id])
      end

      def create_params
        params.require(:maintenance_request).permit(:unit_id, :title, :description, :category, :priority, :estimated_cost)
      end

      def update_params
        params.require(:maintenance_request).permit(:status, :priority, :estimated_cost, :actual_cost, :resolution_notes)
      end
    end
  end
end
