module Api
  module V1
    class ReportsController < ApplicationController
      before_action :authenticate_user!
      before_action :set_organization
      before_action :set_building

      def financial_summary
        authorize @building, :read_reports?
        result = Reports::BuildingFinancialSummaryService.new(building: @building).call
        render_service_result(result)
      end

      private

      def set_organization
        @organization = Organization.find(params[:organization_id])
      end

      def set_building
        @building = @organization.buildings.find(params[:building_id])
      end
    end
  end
end
