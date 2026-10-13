module Api
  module V1
    class InvoicesController < ApplicationController
      before_action :authenticate_user!
      before_action :set_organization
      before_action :set_building
      before_action :set_invoice, only: %i[show void]

      def index
        authorize Invoice.new(organization: @organization, building: @building), :index?
        invoices = InvoicePolicy::Scope.new(current_user, @building.invoices, building: @building)
                                       .resolve
                                       .includes(:unit)
                                       .order(due_on: :desc, id: :desc)
        invoices = invoices.where(status: params[:status]) if params[:status].present?
        invoices = invoices.where(billing_type: params[:billing_type]) if params[:billing_type].present?

        render_success(invoices.map { |inv| InvoiceSerializer.new(inv).as_json })
      end

      def show
        authorize @invoice
        render_success(InvoiceSerializer.new(@invoice, include_details: true).as_json)
      end

      def void
        authorize @invoice, :create?
        result = Billing::VoidInvoiceService.new(
          invoice: @invoice,
          actor: current_user,
          reason: params[:reason]
        ).call

        render_service_result(result, serializer: ->(inv) { InvoiceSerializer.new(inv, include_details: true).as_json })
      end

      def create
        authorize Invoice.new(organization: @organization, building: @building), :create?
        result = Billing::CreateInvoiceService.new(
          building: @building,
          creator: current_user,
          params: invoice_params
        ).call

        render_service_result(result, serializer: ->(inv) { InvoiceSerializer.new(inv, include_details: true).as_json })
      end

      def generate_from_expense
        authorize Invoice.new(organization: @organization, building: @building), :generate_from_expense?
        expense = @building.expenses.find(params[:expense_id])

        result = Billing::GenerateInvoicesFromExpenseService.new(
          expense: expense,
          creator: current_user,
          billing_type: params[:billing_type].presence || "one_time",
          billing_period: params[:billing_period].presence,
          issued_on: params[:issued_on].present? ? Date.parse(params[:issued_on].to_s) : Date.current,
          due_on: params[:due_on].present? ? Date.parse(params[:due_on].to_s) : Date.current + 15.days
        ).call

        render_service_result(
          result,
          serializer: ->(invoices) { invoices.map { |inv| InvoiceSerializer.new(inv).as_json } }
        )
      end

      private

      def set_organization
        @organization = Organization.find(params[:organization_id])
      end

      def set_building
        @building = @organization.buildings.find(params[:building_id])
      end

      def set_invoice
        @invoice = @building.invoices.find(params[:id])
      end

      def invoice_params
        params.require(:invoice).permit(
          :unit_id, :billing_type, :billing_period, :title, :description,
          :total_amount, :currency, :issued_on, :due_on
        )
      end
    end
  end
end
