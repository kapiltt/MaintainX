module Api
  module V1
    class UnitsController < ApplicationController
      before_action :authenticate_user!
      before_action :set_organization
      before_action :set_building
      before_action :set_unit, only: %i[show update destroy]

      def index
        authorize @building, :read_units?
        units = @building.units.includes(:floor, :wing, :region, :owner_user, :tenant_user).order(:unit_number)
        if %w[owner tenant].include?(current_user.effective_role_for(@building)) && !current_user.super_admin?
          units = units.where("owner_user_id = :uid OR tenant_user_id = :uid", uid: current_user.id)
        end
        units = units.where(unit_type: params[:unit_type]) if params[:unit_type].present?
        units = units.where(floor_id: params[:floor_id]) if params[:floor_id].present?
        units = units.where(wing_id: params[:wing_id]) if params[:wing_id].present?
        units = units.where(region_id: params[:region_id]) if params[:region_id].present?
        units = units.where(occupancy_status: params[:occupancy_status]) if params[:occupancy_status].present?

        render_success(units.map { |unit| UnitSerializer.new(unit).as_json })
      end

      def show
        authorize @building, :read_units?
        if %w[owner tenant].include?(current_user.effective_role_for(@building)) && !current_user.super_admin?
          unless @unit.owner_user_id == current_user.id || @unit.tenant_user_id == current_user.id
            raise Pundit::NotAuthorizedError
          end
        end
        can_view_expenses = current_user.super_admin? ||
                            policy(Expense.new(organization: @organization, building: @building)).index? ||
                            @unit.owner_user_id == current_user.id ||
                            @unit.tenant_user_id == current_user.id
        render_success(UnitSerializer.new(@unit, include_expenses: can_view_expenses).as_json)
      end

      def create
        authorize @building, :manage_units?
        result = Buildings::CreateUnitService.new(
          building: @building,
          params: unit_params
        ).call

        render_service_result(result, serializer: ->(unit) { UnitSerializer.new(unit).as_json })
      end

      def update
        authorize @building, :manage_units?
        result = Buildings::UpdateUnitService.new(
          unit: @unit,
          params: unit_params
        ).call

        render_service_result(result, serializer: ->(unit) { UnitSerializer.new(unit).as_json })
      end

      def destroy
        authorize @building, :manage_units?
        ActiveRecord::Base.transaction do
          @unit.destroy!
          @building.update!(total_area_sqft: @building.units.sum(:area_sqft))
        end
        render_success({ deleted: true })
      end

      private

      def set_organization
        @organization = Organization.find(params[:organization_id])
      end

      def set_building
        @building = @organization.buildings.find(params[:building_id])
      end

      def set_unit
        @unit = @building.units.find(params[:id])
      end

      def unit_params
        params.require(:unit).permit(
          :unit_number, :unit_type, :area_sqft, :occupants_count, :occupancy_status, :billable,
          :floor_id, :wing_id, :region_id, :owner_user_id, :tenant_user_id, :description
        )
      end
    end
  end
end
