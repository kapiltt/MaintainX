class FloorSerializer
  def initialize(floor)
    @floor = floor
  end

  def as_json(*)
    {
      id: @floor.id,
      organization_id: @floor.organization_id,
      building_id: @floor.building_id,
      wing_id: @floor.wing_id,
      name: @floor.name,
      floor_number: @floor.floor_number,
      created_at: @floor.created_at,
      updated_at: @floor.updated_at
    }
  end
end
