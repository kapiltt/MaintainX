module Api
  module V1
    class NotificationsController < ApplicationController
      before_action :authenticate_user!
      before_action :set_organization

      def index
        authorize Notification.new(organization: @organization), :index?
        notifications = @organization.notifications
                                     .where(user_id: current_user.id)
                                     .order(created_at: :desc)
                                     .limit(50)
        render_success(notifications.map { |n| NotificationSerializer.new(n).as_json })
      end

      def mark_read
        notification = @organization.notifications.where(user_id: current_user.id).find(params[:id])
        authorize notification, :mark_read?
        notification.mark_as_read!
        render_success(NotificationSerializer.new(notification).as_json)
      end

      private

      def set_organization
        @organization = Organization.find(params[:organization_id])
      end
    end
  end
end
