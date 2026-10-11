class ExpenseSerializer
  def initialize(expense, include_allocations: false, current_user: nil)
    @expense = expense
    @include_allocations = include_allocations
    @current_user = current_user
  end

  def as_json(*)
    payload = {
      id: @expense.id,
      organization_id: @expense.organization_id,
      building_id: @expense.building_id,
      expense_category_id: @expense.expense_category_id,
      category_name: @expense.expense_category.name,
      created_by_user_id: @expense.created_by_user_id,
      published_by_user_id: @expense.published_by_user_id,
      title: @expense.title,
      description: @expense.description,
      amount: @expense.amount.to_s("F"),
      currency: @expense.currency,
      expense_date: @expense.expense_date.iso8601,
      allocation_method: @expense.allocation_method,
      allocation_config: @expense.allocation_config,
      receipt_url: @expense.receipt_url,
      receipt_reference: @expense.receipt_reference,
      status: @expense.status,
      published_at: @expense.published_at,
      created_at: @expense.created_at,
      updated_at: @expense.updated_at
    }

    if @include_allocations
      allocations = @expense.expense_allocations.includes(:unit).order("units.unit_number")
      if @current_user && !@current_user.super_admin? &&
         %w[owner tenant].include?(@current_user.effective_role_for(@expense.building))
        allocations = allocations.joins(:unit).where(
          "units.owner_user_id = :uid OR units.tenant_user_id = :uid",
          uid: @current_user.id
        )
      end

      payload[:allocations] = allocations.map do |alloc|
        ExpenseAllocationSerializer.new(alloc).as_json
      end
    end

    payload
  end
end
