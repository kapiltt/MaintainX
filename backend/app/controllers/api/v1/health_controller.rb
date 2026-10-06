module Api
  module V1
    class HealthController < ApplicationController
      def show
        ActiveRecord::Base.connection.execute("SELECT 1")
        redis_status = check_redis

        render_success(
          {
            status: "ok",
            database: "ok",
            redis: redis_status,
            timestamp: Time.current.iso8601
          }
        )
      rescue StandardError => e
        render_error(
          code: "health_check_failed",
          message: e.message,
          status: :service_unavailable
        )
      end

      private

      def check_redis
        Authentication::TokenDenylist.redis_client.ping == "PONG" ? "ok" : "degraded"
      rescue StandardError
        "unavailable"
      end
    end
  end
end
