module Billing
  class VerifyPaymentService
    def initialize(payment:, verifier:)
      @payment = payment
      @verifier = verifier
    end

    def call
      ActiveRecord::Base.transaction do
        @payment.lock!
        invoice = @payment.invoice
        invoice.lock!

        unless @payment.pending?
          return ServiceResult.fail(
            error_code: "invalid_state",
            error_message: "Only pending payments can be verified",
            status: :unprocessable_entity
          )
        end

        if BigDecimal(@payment.amount.to_s) > BigDecimal(invoice.balance_due.to_s)
          return ServiceResult.fail(
            error_code: "overpayment_not_allowed",
            error_message: "Payment exceeds current invoice balance due",
            status: :unprocessable_entity
          )
        end

        @payment.update!(
          status: "verified",
          verified_by_user: @verifier,
          verified_at: Time.current
        )
        invoice.recalculate_totals!

        Audit::RecordLogService.record!(
          organization: @payment.organization,
          building: @payment.building,
          actor: @verifier,
          action: "payment.verified",
          auditable: @payment,
          metadata: { amount: @payment.amount.to_s("F"), invoice_id: invoice.id }
        )
      end

      recipient_ids = (
        [ @payment.submitted_by_user_id ] +
        Notifications::Dispatcher.unit_recipient_ids(@payment.invoice.unit)
      ).compact.uniq
      Notifications::Dispatcher.notify_users(
        organization_id: @payment.organization_id,
        user_ids: recipient_ids,
        title: "Payment Verified: #{@payment.invoice.invoice_number}",
        body: "Payment of #{@payment.currency} #{@payment.amount.to_s('F')} has been verified.",
        notification_type: "payment",
        metadata: { payment_id: @payment.id, invoice_id: @payment.invoice_id, building_id: @payment.building_id }
      )

      ServiceResult.ok(@payment.reload, status: :ok)
    end
  end
end
