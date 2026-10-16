module Authentication
  class JwtService
    ALGORITHM = "HS256".freeze

    class RevokedTokenError < JWT::DecodeError; end
    class InvalidTokenTypeError < JWT::DecodeError; end

    def self.access_ttl
      ENV.fetch("JWT_ACCESS_TTL_MINUTES", 15).to_i.minutes
    end

    def self.refresh_ttl
      ENV.fetch("JWT_REFRESH_TTL_DAYS", 7).to_i.days
    end

    def self.secret_key
      ENV.fetch("JWT_SECRET_KEY") { Rails.application.secret_key_base }
    end

    def self.encode_access_token(user)
      now = Time.current
      payload = {
        sub: user.id,
        jti: SecureRandom.uuid,
        iat: now.to_i,
        exp: (now + access_ttl).to_i,
        type: "access"
      }
      JWT.encode(payload, secret_key, ALGORITHM)
    end

    def self.decode_access_token(token)
      decoded = JWT.decode(token, secret_key, true, { algorithm: ALGORITHM })
      payload = decoded.first

      raise InvalidTokenTypeError, "Invalid token type" unless payload["type"] == "access"
      raise RevokedTokenError, "Token has been revoked" if TokenDenylist.revoked?(payload["jti"])

      payload
    end

    def self.issue_refresh_token!(user:, family_id: nil, user_agent: nil, ip_address: nil)
      raw_token = SecureRandom.urlsafe_base64(48)
      record = user.refresh_tokens.create!(
        token_digest: RefreshToken.digest(raw_token),
        family_id: family_id || SecureRandom.uuid,
        expires_at: Time.current + refresh_ttl,
        user_agent: user_agent&.slice(0, 255),
        ip_address: ip_address&.slice(0, 64)
      )
      [ raw_token, record ]
    end
  end
end
