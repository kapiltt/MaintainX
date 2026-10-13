module Billing
  class CreateInvoiceService
    def initialize(building:, creator:, params:)
      @building = building
      @creator = creator
      @params = params
    end

    def call
      unit = @building.units.find_by(id: @params[:unit_id])
      unless unit
        return ServiceResult.fail(error_code: "unit_not_found", error_message: "Unit not found", status: :not_found)
      end

      total_amount = BigDecimal(@params[:total_amount].to_s).round(2)
      issued_on = @params[:issued_on].present? ? Date.parse(@params[:issued_on].to_s) : Date.current
      due_on = @params[:due_on].present? ? Date.parse(@params[:due_on].to_s) : issued_on + 15.days
      billing_type = @params[:billing_type].presence || "one_time"
      billing_period = @params[:billing_period].presence

      if billing_type == "monthly" && billing_period.present?
        exists = Invoice.where(
          building_id: @building.id,
          unit_id: unit.id,
          billing_type: "monthly",
          billing_period: billing_period
        ).where.not(status: "void").exists?

        if exists
          return ServiceResult.fail(
            error_code: "duplicate_invoice",
            error_message: "Monthly invoice already exists for this unit and period",
            status: :unprocessable_entity
          )
        end
      end

      invoice = nil
      ActiveRecord::Base.transaction do
        invoice = Invoice.new(
          organization: @building.organization,
          building: @building,
          unit: unit,
          created_by_user: @creator,
          invoice_number: "INV-#{@building.code}-#{Time.current.strftime('%Y%m%d')}-#{SecureRandom.hex(3).upcase}",
          billing_type: billing_type,
          billing_period: billing_period,
          title: @params[:title],
          description: @params[:description],
          total_amount: total_amount,
          paid_amount: BigDecimal("0.00"),
          balance_due: total_amount,
          currency: @params[:currency].presence || "USD",
          status: due_on < Date.current ? "overdue" : "unpaid",
          issued_on: issued_on,
          due_on: due_on
        )

        unless invoice.save
          return ServiceResult.fail(
            error_code: "validation_error",
            error_message: "Invoice creation failed",
            status: :unprocessable_entity,
            details: invoice.errors.messages
          )
        end

        invoice.invoice_line_items.create!(
          description: invoice.title,
          amount: total_amount
        )
      end

      recipient_ids = Notifications::Dispatcher.unit_recipient_ids(unit)
      Notifications::Dispatcher.notify_users(
        organization_id: @building.organization_id,
        user_ids: recipient_ids,
        title: "New Invoice: #{invoice.invoice_number}",
        body: "#{invoice.title} — #{invoice.currency} #{invoice.total_amount.to_s('F')} due on #{invoice.due_on}.",
        notification_type: "billing",
        metadata: { invoice_id: invoice.id, building_id: @building.id, unit_id: unit.id }
      )

      ServiceResult.ok(invoice, status: :created)
    end
  end
end
