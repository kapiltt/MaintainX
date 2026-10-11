module Expenses
  class ReviseExpenseService
    def initialize(expense:, actor:)
      @expense = expense
      @actor = actor
    end

    def call
      new_draft = nil

      ActiveRecord::Base.transaction do
        @expense.lock!

        unless @expense.published?
          return ServiceResult.fail(
            error_code: "not_published",
            error_message: "Only published expenses can be revised",
            status: :unprocessable_entity
          )
        end

        if Invoice.where(expense_id: @expense.id).where.not(status: "void").exists?
          return ServiceResult.fail(
            error_code: "invoices_already_generated",
            error_message: "Cannot revise an expense after invoices have been generated; create an adjustment expense instead",
            status: :unprocessable_entity
          )
        end

        @expense.update!(status: "cancelled")

        new_draft = @expense.building.expenses.create!(
          organization: @expense.organization,
          expense_category: @expense.expense_category,
          created_by_user: @actor,
          title: @expense.title,
          description: @expense.description,
          amount: @expense.amount,
          currency: @expense.currency,
          expense_date: @expense.expense_date,
          allocation_method: @expense.allocation_method,
          allocation_config: @expense.allocation_config,
          receipt_url: @expense.receipt_url,
          receipt_reference: @expense.receipt_reference,
          status: "draft"
        )

        Audit::RecordLogService.record!(
          organization: @expense.organization,
          building: @expense.building,
          actor: @actor,
          action: "expense.revised",
          auditable: new_draft,
          metadata: { superseded_expense_id: @expense.id }
        )
      end

      ServiceResult.ok(new_draft, status: :created)
    end
  end
end
