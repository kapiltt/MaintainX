module Billing
  class RecordPaymentService
    def initialize(invoice:, submitter:, params:)
      @invoice = invoice
      @submitter = submitter
      @params = params
    end

    def call
      amount = BigDecimal(@params[:amount].to_s).round(2)
      return ServiceResult.fail(error_code: "invalid_amount", error_message: "Payment amount must be positive") if amount <= 0

      payment = nil

      ActiveRecord::Base.transaction do
        @invoice.lock!

        if @invoice.status == "void" || @invoice.status == "paid"
          return ServiceResult.fail(
            error_code: "invoice_not_payable",
            error_message: "Invoice is already #{@invoice.status}",
            status: :unprocessable_entity
          )
        end

        if amount > BigDecimal(@invoice.balance_due.to_s)
          return ServiceResult.fail(
            error_code: "overpayment_not_allowed",
            error_message: "Payment amount (#{amount.to_s('F')}) exceeds balance due (#{@invoice.balance_due.to_s('F')})",
            status: :unprocessable_entity
          )
        end

        payment = @invoice.payments.build(
          organization: @invoice.organization,
          building: @invoice.building,
          submitted_by_user: @submitter,
          amount: amount,
          currency: @invoice.currency,
          payment_method: @params[:payment_method],
          status: "pending",
          reference_number: @params[:reference_number],
          paid_on: @params[:paid_on].present? ? Date.parse(@params[:paid_on].to_s) : Date.current,
          notes: @params[:notes]
        )

        unless payment.save
          return ServiceResult.fail(
            error_code: "validation_error",
            error_message: "Payment submission failed",
            status: :unprocessable_entity,
            details: payment.errors.messages
          )
        end
      end

      verifier_ids = Notifications::Dispatcher.building_role_user_ids(
        building: @invoice.building,
        roles: %w[building_admin treasurer],
        exclude_user_id: @submitter.id
      )
      Notifications::Dispatcher.notify_users(
        organization_id: @invoice.organization_id,
        user_ids: verifier_ids,
        title: "Payment Submitted: #{@invoice.invoice_number}",
        body: "#{@submitter.full_name} submitted #{payment.currency} #{payment.amount.to_s('F')} via #{payment.payment_method} (pending verification).",
        notification_type: "payment",
        metadata: { payment_id: payment.id, invoice_id: @invoice.id, building_id: @invoice.building_id }
      )

      ServiceResult.ok(payment, status: :created)
    end
  end
end
