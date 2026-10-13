module Billing
  class VoidInvoiceService
    def initialize(invoice:, actor:, reason: nil)
      @invoice = invoice
      @actor = actor
      @reason = reason.to_s.strip
    end

    def call
      ActiveRecord::Base.transaction do
        @invoice.lock!

        if @invoice.status == "void"
          return ServiceResult.fail(
            error_code: "already_void",
            error_message: "Invoice is already void",
            status: :unprocessable_entity
          )
        end

        if @invoice.payments.where(status: %w[verified pending]).exists?
          return ServiceResult.fail(
            error_code: "has_active_payments",
            error_message: "Cannot void an invoice with pending or verified payments",
            status: :unprocessable_entity
          )
        end

        @invoice.update!(
          status: "void",
          balance_due: BigDecimal("0.00")
        )

        Audit::RecordLogService.record!(
          organization: @invoice.organization,
          building: @invoice.building,
          actor: @actor,
          action: "invoice.voided",
          auditable: @invoice,
          metadata: { invoice_number: @invoice.invoice_number, reason: @reason.presence }
        )
      end

      recipient_ids = Notifications::Dispatcher.unit_recipient_ids(@invoice.unit)
      Notifications::Dispatcher.notify_users(
        organization_id: @invoice.organization_id,
        user_ids: recipient_ids,
        title: "Invoice Voided: #{@invoice.invoice_number}",
        body: "#{@invoice.title} has been voided.",
        notification_type: "billing",
        metadata: { invoice_id: @invoice.id, building_id: @invoice.building_id, unit_id: @invoice.unit_id }
      )

      ServiceResult.ok(@invoice.reload, status: :ok)
    end
  end
end
