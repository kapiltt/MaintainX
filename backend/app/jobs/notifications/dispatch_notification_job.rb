module Notifications
  class DispatchNotificationJob < ApplicationJob
    queue_as :default

    def perform(organization_id:, user_id:, title:, body:, notification_type: "info", metadata: {})
      Notification.create!(
        organization_id: organization_id,
        user_id: user_id,
        title: title,
        body: body,
        notification_type: notification_type,
        metadata: metadata
      )
    end
  end
end
