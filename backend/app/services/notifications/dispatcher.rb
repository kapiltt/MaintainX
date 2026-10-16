module Notifications
  class Dispatcher
    def self.notify_users(organization_id:, user_ids:, title:, body:, notification_type: "info", metadata: {})
      user_ids.compact.uniq.each do |uid|
        DispatchNotificationJob.perform_later(
          organization_id: organization_id,
          user_id: uid,
          title: title,
          body: body,
          notification_type: notification_type,
          metadata: metadata
        )
      end
    end

    def self.unit_recipient_ids(unit)
      return [] unless unit

      [ unit.owner_user_id, unit.tenant_user_id ].compact.uniq
    end

    def self.building_role_user_ids(building:, roles:, exclude_user_id: nil)
      active_org_user_ids = OrganizationMembership.active
                                                  .where(organization_id: building.organization_id)
                                                  .pluck(:user_id)
      return [] if active_org_user_ids.empty?

      org_role_ids = OrganizationMembership.active
                                           .where(organization_id: building.organization_id, role: roles)
                                           .pluck(:user_id)
      bld_role_ids = BuildingMembership.active
                                       .where(building_id: building.id, user_id: active_org_user_ids, role: roles)
                                       .pluck(:user_id)
      ids = (org_role_ids + bld_role_ids).uniq
      exclude_user_id ? ids - [ exclude_user_id ] : ids
    end
  end
end
