class ExpenseAllocationSerializer
  def initialize(allocation)
    @allocation = allocation
  end

  def as_json(*)
    {
      id: @allocation.id,
      expense_id: @allocation.expense_id,
      unit_id: @allocation.unit_id,
      unit_number: @allocation.unit.unit_number,
      unit_type: @allocation.unit.unit_type,
      included: @allocation.included,
      exclusion_reason: @allocation.exclusion_reason,
      allocation_basis_value: @allocation.allocation_basis_value&.to_s("F"),
      share_percentage: @allocation.share_percentage.to_s("F"),
      amount: @allocation.amount.to_s("F"),
      created_at: @allocation.created_at
    }
  end
end
