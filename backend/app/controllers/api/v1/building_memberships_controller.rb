module Api
  module V1
    class BuildingMembershipsController < ApplicationController
      before_action :authenticate_user!
      before_action :set_organization
      before_action :set_building

      def index
        authorize @building, :read_members?
        memberships = @building.building_memberships.includes(:user).order(:created_at)
        render_success(memberships.map { |m| BuildingMembershipSerializer.new(m).as_json })
      end

      def create
        authorize @building, :manage_members?
        result = Buildings::UpsertBuildingMembershipService.new(
          building: @building,
          params: member_params
        ).call

        render_service_result(result, serializer: ->(m) { BuildingMembershipSerializer.new(m).as_json })
      end

      def destroy
        authorize @building, :manage_members?
        membership = @building.building_memberships.find(params[:id])
        membership.destroy!
        render_success({ deleted: true })
      end

      private

      def set_organization
        @organization = Organization.find(params[:organization_id])
      end

      def set_building
        @building = @organization.buildings.find(params[:building_id])
      end

      def member_params
        params.require(:member).permit(:user_id, :email, :role, :status)
      end
    end
  end
end
