module Api
  module V1
    class OrganizationMembershipsController < ApplicationController
      before_action :authenticate_user!
      before_action :set_organization
      before_action :set_membership, only: %i[update]

      def index
        authorize OrganizationMembership.new(organization: @organization), :index?
        memberships = @organization.organization_memberships.includes(:user).order(:created_at)
        render_success(
          memberships.map { |membership| OrganizationMembershipSerializer.new(membership).as_json }
        )
      end

      def create
        authorize OrganizationMembership.new(organization: @organization), :create?
        result = Organizations::AddMemberService.new(
          organization: @organization,
          params: create_member_params
        ).call

        render_service_result(
          result,
          serializer: ->(membership) { OrganizationMembershipSerializer.new(membership).as_json }
        )
      end

      def update
        authorize @membership, :update?
        result = Organizations::UpdateMembershipService.new(
          membership: @membership,
          params: update_member_params
        ).call

        render_service_result(
          result,
          serializer: ->(membership) { OrganizationMembershipSerializer.new(membership).as_json }
        )
      end

      private

      def set_organization
        @organization = Organization.find(params[:organization_id])
      end

      def set_membership
        @membership = @organization.organization_memberships.find(params[:membership_id])
      end

      def create_member_params
        params.require(:member).permit(:user_id, :email, :role, :status)
      end

      def update_member_params
        params.require(:member).permit(:role, :status)
      end
    end
  end
end
