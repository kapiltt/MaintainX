module Api
  module V1
    class PaymentsController < ApplicationController
      before_action :authenticate_user!
      before_action :set_organization
      before_action :set_building
      before_action :set_payment, only: %i[verify reject reverse]

      def index
        authorize Payment.new(organization: @organization, building: @building), :index?
        scoped_invoices = InvoicePolicy::Scope.new(current_user, @building.invoices, building: @building).resolve
        payments = @building.payments
                            .where(invoice_id: scoped_invoices.select(:id))
                            .includes(:submitted_by_user, invoice: :unit)
                            .order(created_at: :desc)
        payments = payments.where(status: params[:status]) if params[:status].present?

        render_success(payments.map { |p| PaymentSerializer.new(p).as_json })
      end

      def create
        invoice = @building.invoices.find(params[:invoice_id])
        authorize Payment.new(organization: @organization, building: @building, invoice: invoice), :create?

        result = Billing::RecordPaymentService.new(
          invoice: invoice,
          submitter: current_user,
          params: payment_params
        ).call

        render_service_result(result, serializer: ->(p) { PaymentSerializer.new(p).as_json })
      end

      def verify
        authorize @payment, :verify?
        result = Billing::VerifyPaymentService.new(payment: @payment, verifier: current_user).call
        render_service_result(result, serializer: ->(p) { PaymentSerializer.new(p).as_json })
      end

      def reject
        authorize @payment, :reject?
        result = Billing::RejectPaymentService.new(
          payment: @payment,
          actor: current_user,
          reason: params[:reason]
        ).call
        render_service_result(result, serializer: ->(p) { PaymentSerializer.new(p).as_json })
      end

      def reverse
        authorize @payment, :reverse?
        result = Billing::ReversePaymentService.new(
          payment: @payment,
          actor: current_user,
          reason: params[:reason]
        ).call
        render_service_result(result, serializer: ->(p) { PaymentSerializer.new(p).as_json })
      end

      private

      def set_organization
        @organization = Organization.find(params[:organization_id])
      end

      def set_building
        @building = @organization.buildings.find(params[:building_id])
      end

      def set_payment
        @payment = @building.payments.find(params[:id])
      end

      def payment_params
        params.require(:payment).permit(:amount, :payment_method, :reference_number, :paid_on, :notes)
      end
    end
  end
end
