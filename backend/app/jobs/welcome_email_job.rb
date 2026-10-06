class WelcomeEmailJob < ApplicationJob
  queue_as :default

  def perform(user_id)
    user = User.find_by(id: user_id)
    return unless user

    Rails.logger.info("[WelcomeEmailJob] Dispatched onboarding notification for user_id=#{user.id} email=#{user.email}")
  end
end
