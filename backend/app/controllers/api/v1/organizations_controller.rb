module Api
  module V1
    class OrganizationsController < ApplicationController
      before_action :authenticate_user!
      before_action :set_organization, only: %i[show update]

      def index
        authorize Organization
        organizations = policy_scope(Organization).order(:name)
        render_success(
          organizations.map { |org| OrganizationSerializer.new(org, current_user: current_user).as_json }
        )
      end

      def show
        authorize @organization
        render_success(OrganizationSerializer.new(@organization, current_user: current_user).as_json)
      end

      def create
        authorize Organization
        result = Organizations::CreateOrganizationService.new(
          creator: current_user,
          params: organization_params
        ).call

        render_service_result(
          result,
          serializer: ->(org) { OrganizationSerializer.new(org, current_user: current_user).as_json }
        )
      end

      def update
        authorize @organization
        result = Organizations::UpdateOrganizationService.new(
          organization: @organization,
          params: organization_params
        ).call

        render_service_result(
          result,
          serializer: ->(org) { OrganizationSerializer.new(org, current_user: current_user).as_json }
        )
      end

      private

      def set_organization
        @organization = Organization.find(params[:id])
      end

      def organization_params
        permitted = %i[name slug]
        permitted << :status if current_user.super_admin?
        params.require(:organization).permit(*permitted)
      end
    end
  end
end
