class RegionSerializer
  def initialize(region)
    @region = region
  end

  def as_json(*)
    {
      id: @region.id,
      organization_id: @region.organization_id,
      building_id: @region.building_id,
      name: @region.name,
      code: @region.code,
      description: @region.description,
      created_at: @region.created_at,
      updated_at: @region.updated_at
    }
  end
end
