require "redis"

module Authentication
  class TokenDenylist
    KEY_PREFIX = "maintainx:jwt:denylist:".freeze

    def self.revoke!(jti:, exp:)
      return if jti.blank?

      ttl = [ exp.to_i - Time.now.to_i, 1 ].max
      redis_client.setex("#{KEY_PREFIX}#{jti}", ttl, "1")
    rescue Redis::BaseError => e
      Rails.logger.error("[TokenDenylist] Redis error on revoke!: #{e.message}")
      fallback_store[jti] = exp.to_i
    end

    def self.revoked?(jti)
      return false if jti.blank?

      redis_client.exists?("#{KEY_PREFIX}#{jti}")
    rescue Redis::BaseError => e
      Rails.logger.error("[TokenDenylist] Redis error on revoked?: #{e.message}")
      exp = fallback_store[jti]
      exp.present? && exp > Time.now.to_i
    end

    def self.redis_client
      @redis_client ||= Redis.new(url: ENV.fetch("REDIS_URL", "redis://localhost:6379/0"))
    end

    def self.fallback_store
      @fallback_store ||= {}
    end
  end
end
