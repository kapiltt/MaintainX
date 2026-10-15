module Audit
  class RecordLogService
    def self.record!(organization:, action:, auditable:, actor: nil, building: nil, metadata: {})
      AuditLog.create!(
        organization: organization,
        building: building,
        actor_user: actor,
        action: action,
        auditable_type: auditable.class.name,
        auditable_id: auditable.id,
        metadata: metadata,
        created_at: Time.current
      )
    end
  end
end
