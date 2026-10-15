class NotificationSerializer
  def initialize(notification)
    @notification = notification
  end

  def as_json(*)
    {
      id: @notification.id,
      organization_id: @notification.organization_id,
      user_id: @notification.user_id,
      title: @notification.title,
      body: @notification.body,
      notification_type: @notification.notification_type,
      read_at: @notification.read_at,
      read: @notification.read?,
      metadata: @notification.metadata,
      created_at: @notification.created_at
    }
  end
end
