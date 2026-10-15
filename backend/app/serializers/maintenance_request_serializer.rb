class MaintenanceRequestSerializer
  def initialize(request)
    @request = request
  end

  def as_json(*)
    {
      id: @request.id,
      organization_id: @request.organization_id,
      building_id: @request.building_id,
      unit_id: @request.unit_id,
      unit_number: @request.unit&.unit_number,
      reported_by_user_id: @request.reported_by_user_id,
      reported_by_name: @request.reported_by_user.full_name,
      assigned_to_user_id: @request.assigned_to_user_id,
      assigned_to_name: @request.assigned_to_user&.full_name,
      ticket_number: @request.ticket_number,
      title: @request.title,
      description: @request.description,
      category: @request.category,
      priority: @request.priority,
      status: @request.status,
      estimated_cost: @request.estimated_cost.to_s("F"),
      actual_cost: @request.actual_cost.to_s("F"),
      resolution_notes: @request.resolution_notes,
      resolved_at: @request.resolved_at,
      created_at: @request.created_at,
      updated_at: @request.updated_at
    }
  end
end
