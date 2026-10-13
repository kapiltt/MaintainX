module Billing
  class GenerateInvoicesFromExpenseService
    def initialize(expense:, creator:, billing_type: "one_time", billing_period: nil, issued_on: Date.current, due_on: Date.current + 15.days)
      @expense = expense
      @creator = creator
      @billing_type = billing_type
      @billing_period = billing_period
      @issued_on = issued_on
      @due_on = due_on
    end

    def call
      unless @expense.published?
        return ServiceResult.fail(
          error_code: "expense_not_published",
          error_message: "Invoices can only be generated from published expenses",
          status: :unprocessable_entity
        )
      end

      allocations = @expense.expense_allocations.included.where("amount > 0").includes(:unit).order("units.unit_number")
      if allocations.empty?
        return ServiceResult.fail(
          error_code: "no_billable_allocations",
          error_message: "No positive allocations found for this expense",
          status: :unprocessable_entity
        )
      end

      created_invoices = []

      ActiveRecord::Base.transaction do
        allocations.each do |alloc|
          if duplicate_exists?(alloc.unit_id)
            return ServiceResult.fail(
              error_code: "duplicate_invoice",
              error_message: "An active invoice already exists for unit #{alloc.unit.unit_number}",
              status: :unprocessable_entity
            )
          end

          amount = BigDecimal(alloc.amount.to_s).round(2)
          invoice = Invoice.create!(
            organization: @expense.organization,
            building: @expense.building,
            unit: alloc.unit,
            expense: @expense,
            created_by_user: @creator,
            invoice_number: generate_invoice_number(@expense.building),
            billing_type: @billing_type,
            billing_period: @billing_period,
            title: "#{@expense.title} — #{alloc.unit.unit_number}",
            description: @expense.description,
            total_amount: amount,
            paid_amount: BigDecimal("0.00"),
            balance_due: amount,
            currency: @expense.currency,
            status: @due_on < Date.current ? "overdue" : "unpaid",
            issued_on: @issued_on,
            due_on: @due_on
          )

          invoice.invoice_line_items.create!(
            expense_allocation: alloc,
            description: "#{@expense.title} (#{alloc.share_percentage.to_s('F')}%)",
            amount: amount
          )

          created_invoices << invoice
        end
      end

      created_invoices.each do |invoice|
        recipient_ids = Notifications::Dispatcher.unit_recipient_ids(invoice.unit)
        next if recipient_ids.empty?

        Notifications::Dispatcher.notify_users(
          organization_id: @expense.organization_id,
          user_ids: recipient_ids,
          title: "New Invoice: #{invoice.invoice_number}",
          body: "#{invoice.title} — #{invoice.currency} #{invoice.total_amount.to_s('F')} due on #{invoice.due_on}.",
          notification_type: "billing",
          metadata: { invoice_id: invoice.id, building_id: @expense.building_id, unit_id: invoice.unit_id }
        )
      end

      ServiceResult.ok(created_invoices, status: :created)
    end

    private

    def duplicate_exists?(unit_id)
      return true if Invoice.where(expense_id: @expense.id, unit_id: unit_id).where.not(status: "void").exists?

      if @billing_type == "monthly" && @billing_period.present?
        return Invoice.where(
          building_id: @expense.building_id,
          unit_id: unit_id,
          billing_type: "monthly",
          billing_period: @billing_period
        ).where.not(status: "void").exists?
      end

      false
    end

    def generate_invoice_number(building)
      "INV-#{building.code}-#{Time.current.strftime('%Y%m%d')}-#{SecureRandom.hex(3).upcase}"
    end
  end
end
