class ExpenseCategorySerializer
  def initialize(category)
    @category = category
  end

  def as_json(*)
    {
      id: @category.id,
      organization_id: @category.organization_id,
      name: @category.name,
      code: @category.code,
      description: @category.description,
      active: @category.active,
      created_at: @category.created_at,
      updated_at: @category.updated_at
    }
  end
end
