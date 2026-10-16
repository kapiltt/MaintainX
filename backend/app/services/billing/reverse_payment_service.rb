module Billing
  class ReversePaymentService
    def initialize(payment:, actor:, reason:)
      @payment = payment
      @actor = actor
      @reason = reason.to_s.strip
    end

    def call
      if @reason.blank?
        return ServiceResult.fail(
          error_code: "missing_reason",
          error_message: "Reversal reason is required",
          status: :unprocessable_entity
        )
      end

      ActiveRecord::Base.transaction do
        @payment.lock!
        invoice = @payment.invoice
        invoice.lock!

        unless @payment.verified?
          return ServiceResult.fail(
            error_code: "invalid_state",
            error_message: "Only verified payments can be reversed",
            status: :unprocessable_entity
          )
        end

        @payment.update!(
          status: "reversed",
          reversed_by_user: @actor,
          reversed_at: Time.current,
          reversal_reason: @reason
        )
        invoice.recalculate_totals!

        Audit::RecordLogService.record!(
          organization: @payment.organization,
          building: @payment.building,
          actor: @actor,
          action: "payment.reversed",
          auditable: @payment,
          metadata: { amount: @payment.amount.to_s("F"), reason: @reason, invoice_id: invoice.id }
        )
      end

      recipient_ids = (
        [ @payment.submitted_by_user_id ] +
        Notifications::Dispatcher.unit_recipient_ids(@payment.invoice.unit)
      ).compact.uniq
      Notifications::Dispatcher.notify_users(
        organization_id: @payment.organization_id,
        user_ids: recipient_ids,
        title: "Payment Reversed: #{@payment.invoice.invoice_number}",
        body: "Payment of #{@payment.currency} #{@payment.amount.to_s('F')} was reversed: #{@reason}",
        notification_type: "payment",
        metadata: { payment_id: @payment.id, invoice_id: @payment.invoice_id, building_id: @payment.building_id }
      )

      ServiceResult.ok(@payment.reload, status: :ok)
    end
  end
end
