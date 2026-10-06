module Authentication
  class LogoutService
    def initialize(raw_refresh_token: nil, access_token_payload: nil)
      @raw_refresh_token = raw_refresh_token
      @access_token_payload = access_token_payload
    end

    def call
      if @raw_refresh_token.present?
        token_record = RefreshToken.find_by(token_digest: RefreshToken.digest(@raw_refresh_token))
        token_record&.revoke! if token_record&.revoked_at.nil?
      end

      if @access_token_payload.present? && @access_token_payload["jti"].present?
        TokenDenylist.revoke!(
          jti: @access_token_payload["jti"],
          exp: @access_token_payload["exp"]
        )
      end

      ServiceResult.ok({ message: "Logged out successfully" }, status: :ok)
    end
  end
end
