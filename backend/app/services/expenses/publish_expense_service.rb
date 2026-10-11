module Expenses
  class PublishExpenseService
    def initialize(expense:, publisher:)
      @expense = expense
      @publisher = publisher
    end

    def call
      ActiveRecord::Base.transaction do
        @expense.lock!

        unless @expense.draft?
          return ServiceResult.fail(
            error_code: "already_published",
            error_message: "Only draft expenses can be published",
            status: :unprocessable_entity
          )
        end

        calc_result = AllocationCalculator.new(
          building: @expense.building,
          amount: @expense.amount,
          allocation_method: @expense.allocation_method,
          allocation_config: @expense.allocation_config
        ).call

        return calc_result if calc_result.failure?

        unless calc_result.data[:reconciled]
          return ServiceResult.fail(
            error_code: "reconciliation_error",
            error_message: "Allocated amounts do not reconcile to expense total",
            status: :unprocessable_entity
          )
        end

        @expense.expense_allocations.destroy_all

        calc_result.data[:allocations].each do |row|
          @expense.expense_allocations.create!(
            organization: @expense.organization,
            unit: row[:unit],
            included: row[:included],
            exclusion_reason: row[:exclusion_reason],
            allocation_basis_value: row[:allocation_basis_value],
            share_percentage: row[:share_percentage],
            amount: row[:amount]
          )
        end

        @expense.update!(
          status: "published",
          published_at: Time.current,
          published_by_user: @publisher
        )

        Audit::RecordLogService.record!(
          organization: @expense.organization,
          building: @expense.building,
          actor: @publisher,
          action: "expense.published",
          auditable: @expense,
          metadata: { amount: @expense.amount.to_s("F"), method: @expense.allocation_method }
        )
      end

      @expense.expense_allocations.included.where("amount > 0").includes(:unit).each do |alloc|
        recipient_ids = Notifications::Dispatcher.unit_recipient_ids(alloc.unit)
        next if recipient_ids.empty?

        Notifications::Dispatcher.notify_users(
          organization_id: @expense.organization_id,
          user_ids: recipient_ids,
          title: "New Expense Published: #{@expense.title}",
          body: "#{@expense.currency} #{alloc.amount.to_s('F')} allocated to unit #{alloc.unit.unit_number} (#{@expense.building.name}).",
          notification_type: "expense",
          metadata: { expense_id: @expense.id, building_id: @expense.building_id, unit_id: alloc.unit_id }
        )
      end

      ServiceResult.ok(@expense.reload, status: :ok)
    end
  end
end
