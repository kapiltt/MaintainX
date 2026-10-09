class UnitSerializer
  def initialize(unit, include_expenses: false)
    @unit = unit
    @include_expenses = include_expenses
  end

  def as_json(*)
    payload = {
      id: @unit.id,
      organization_id: @unit.organization_id,
      building_id: @unit.building_id,
      floor_id: @unit.floor_id,
      floor_name: @unit.floor&.name,
      floor_number: @unit.floor&.floor_number,
      wing_id: @unit.wing_id,
      wing_name: @unit.wing&.name,
      region_id: @unit.region_id,
      region_name: @unit.region&.name,
      owner_user_id: @unit.owner_user_id,
      owner_user: @unit.owner_user ? {
        id: @unit.owner_user.id,
        full_name: @unit.owner_user.full_name,
        email: @unit.owner_user.email
      } : nil,
      tenant_user_id: @unit.tenant_user_id,
      tenant_user: @unit.tenant_user ? {
        id: @unit.tenant_user.id,
        full_name: @unit.tenant_user.full_name,
        email: @unit.tenant_user.email
      } : nil,
      unit_number: @unit.unit_number,
      unit_type: @unit.unit_type,
      area_sqft: @unit.area_sqft.to_s("F"),
      occupants_count: @unit.occupants_count,
      occupancy_status: @unit.occupancy_status,
      billable: @unit.billable,
      description: @unit.description,
      created_at: @unit.created_at,
      updated_at: @unit.updated_at
    }

    if @include_expenses
      allocations = @unit.expense_allocations
                         .joins(:expense)
                         .where(expenses: { status: "published" })
                         .includes(expense: :expense_category)
                         .order("expenses.expense_date DESC, expense_allocations.id DESC")

      payload[:currency] = allocations.first&.expense&.currency || "INR"
      payload[:total_allocated_expenses] = BigDecimal(allocations.where(included: true).sum(:amount).to_s).round(2).to_s("F")
      payload[:expense_allocations] = allocations.map do |alloc|
        {
          id: alloc.id,
          expense_id: alloc.expense_id,
          expense_title: alloc.expense.title,
          category_name: alloc.expense.expense_category.name,
          expense_date: alloc.expense.expense_date.iso8601,
          allocation_method: alloc.expense.allocation_method,
          expense_total_amount: alloc.expense.amount.to_s("F"),
          currency: alloc.expense.currency,
          included: alloc.included,
          exclusion_reason: alloc.exclusion_reason,
          share_percentage: alloc.share_percentage.to_s("F"),
          amount: alloc.amount.to_s("F")
        }
      end
    end

    payload
  end
end
