module Api
  module V1
    class BuildingStructuresController < ApplicationController
      before_action :authenticate_user!
      before_action :set_organization
      before_action :set_building

      def show
        authorize @building, :show?
        render_success(
          {
            regions: @building.regions.order(:name).map { |r| RegionSerializer.new(r).as_json },
            wings: @building.wings.order(:name).map { |w| WingSerializer.new(w).as_json },
            floors: @building.floors.order(:floor_number, :name).map { |f| FloorSerializer.new(f).as_json }
          }
        )
      end

      def create_region
        authorize @building, :manage_structure?
        region = @building.regions.build(region_params.merge(organization: @organization))
        if region.save
          render_success(RegionSerializer.new(region).as_json, status: :created)
        else
          render_error(code: "validation_error", message: "Region creation failed", status: :unprocessable_entity, details: region.errors.messages)
        end
      end

      def destroy_region
        authorize @building, :manage_structure?
        @building.regions.find(params[:id]).destroy!
        render_success({ deleted: true })
      end

      def create_wing
        authorize @building, :manage_structure?
        wing = @building.wings.build(wing_params.merge(organization: @organization))
        if wing.save
          render_success(WingSerializer.new(wing).as_json, status: :created)
        else
          render_error(code: "validation_error", message: "Wing creation failed", status: :unprocessable_entity, details: wing.errors.messages)
        end
      end

      def destroy_wing
        authorize @building, :manage_structure?
        @building.wings.find(params[:id]).destroy!
        render_success({ deleted: true })
      end

      def create_floor
        authorize @building, :manage_structure?
        floor = @building.floors.build(floor_params.merge(organization: @organization))
        if floor.save
          render_success(FloorSerializer.new(floor).as_json, status: :created)
        else
          render_error(code: "validation_error", message: "Floor creation failed", status: :unprocessable_entity, details: floor.errors.messages)
        end
      end

      def destroy_floor
        authorize @building, :manage_structure?
        @building.floors.find(params[:id]).destroy!
        render_success({ deleted: true })
      end

      private

      def set_organization
        @organization = Organization.find(params[:organization_id])
      end

      def set_building
        @building = @organization.buildings.find(params[:building_id])
      end

      def region_params
        params.require(:region).permit(:name, :code, :description)
      end

      def wing_params
        params.require(:wing).permit(:name, :code)
      end

      def floor_params
        params.require(:floor).permit(:name, :floor_number, :wing_id)
      end
    end
  end
end
