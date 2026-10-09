class WingSerializer
  def initialize(wing)
    @wing = wing
  end

  def as_json(*)
    {
      id: @wing.id,
      organization_id: @wing.organization_id,
      building_id: @wing.building_id,
      name: @wing.name,
      code: @wing.code,
      created_at: @wing.created_at,
      updated_at: @wing.updated_at
    }
  end
end
