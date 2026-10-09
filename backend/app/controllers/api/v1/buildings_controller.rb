module Api
  module V1
    class BuildingsController < ApplicationController
      before_action :authenticate_user!
      before_action :set_organization
      before_action :set_building, only: %i[show update]

      def index
        authorize Building.new(organization: @organization), :index?
        buildings = BuildingPolicy::Scope.new(current_user, @organization.buildings).resolve.order(:name)
        render_success(
          buildings.map { |building| BuildingSerializer.new(building, current_user: current_user).as_json }
        )
      end

      def show
        authorize @building
        render_success(BuildingSerializer.new(@building, current_user: current_user).as_json)
      end

      def create
        authorize Building.new(organization: @organization), :create?
        result = Buildings::CreateBuildingService.new(
          organization: @organization,
          params: building_params
        ).call

        render_service_result(
          result,
          serializer: ->(building) { BuildingSerializer.new(building, current_user: current_user).as_json }
        )
      end

      def update
        authorize @building
        if @building.update(building_params)
          render_success(BuildingSerializer.new(@building, current_user: current_user).as_json)
        else
          render_error(
            code: "validation_error",
            message: "Building update failed",
            status: :unprocessable_entity,
            details: @building.errors.messages
          )
        end
      end

      private

      def set_organization
        @organization = Organization.find(params[:organization_id])
      end

      def set_building
        @building = @organization.buildings.find(params[:id])
      end

      def building_params
        params.require(:building).permit(
          :name, :code, :building_type, :status,
          :address_line_1, :address_line_2, :city, :state, :postal_code, :country
        )
      end
    end
  end
end
