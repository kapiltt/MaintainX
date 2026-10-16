module Billing
  class RejectPaymentService
    def initialize(payment:, actor:, reason:)
      @payment = payment
      @actor = actor
      @reason = reason.to_s.strip
    end

    def call
      if @reason.blank?
        return ServiceResult.fail(
          error_code: "missing_reason",
          error_message: "Rejection reason is required",
          status: :unprocessable_entity
        )
      end

      ActiveRecord::Base.transaction do
        @payment.lock!

        unless @payment.pending?
          return ServiceResult.fail(
            error_code: "invalid_state",
            error_message: "Only pending payments can be rejected",
            status: :unprocessable_entity
          )
        end

        @payment.update!(
          status: "rejected",
          verified_by_user: @actor,
          rejected_at: Time.current,
          rejection_reason: @reason
        )
      end

      recipient_ids = (
        [ @payment.submitted_by_user_id ] +
        Notifications::Dispatcher.unit_recipient_ids(@payment.invoice.unit)
      ).compact.uniq
      Notifications::Dispatcher.notify_users(
        organization_id: @payment.organization_id,
        user_ids: recipient_ids,
        title: "Payment Rejected: #{@payment.invoice.invoice_number}",
        body: "Payment of #{@payment.currency} #{@payment.amount.to_s('F')} was rejected: #{@reason}",
        notification_type: "payment",
        metadata: { payment_id: @payment.id, invoice_id: @payment.invoice_id, building_id: @payment.building_id }
      )

      ServiceResult.ok(@payment.reload, status: :ok)
    end
  end
end
