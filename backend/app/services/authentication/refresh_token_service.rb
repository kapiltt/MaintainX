module Authentication
  class RefreshTokenService
    def initialize(raw_refresh_token:, user_agent: nil, ip_address: nil)
      @raw_refresh_token = raw_refresh_token.to_s
      @user_agent = user_agent
      @ip_address = ip_address
    end

    def call
      if @raw_refresh_token.blank?
        return ServiceResult.fail(
          error_code: "missing_refresh_token",
          error_message: "Refresh token is required",
          status: :unauthorized
        )
      end

      user = nil
      access_token = nil
      new_raw_refresh_token = nil
      failure_result = nil
      revoke_family_id = nil

      ActiveRecord::Base.transaction do
        token_record = RefreshToken.lock.find_by(token_digest: RefreshToken.digest(@raw_refresh_token))
        unless token_record
          failure_result = ServiceResult.fail(
            error_code: "invalid_refresh_token",
            error_message: "Invalid refresh token",
            status: :unauthorized
          )
          raise ActiveRecord::Rollback
        end

        if token_record.revoked?
          revoke_family_id = token_record.family_id
          failure_result = ServiceResult.fail(
            error_code: "refresh_token_reused",
            error_message: "Refresh token has already been used or revoked",
            status: :unauthorized
          )
          raise ActiveRecord::Rollback
        end

        if token_record.expired?
          failure_result = ServiceResult.fail(
            error_code: "refresh_token_expired",
            error_message: "Refresh token has expired",
            status: :unauthorized
          )
          raise ActiveRecord::Rollback
        end

        user = token_record.user
        unless user.active?
          token_record.revoke!
          failure_result = ServiceResult.fail(
            error_code: "account_inactive",
            error_message: "Your account has been deactivated",
            status: :forbidden
          )
          raise ActiveRecord::Rollback
        end

        new_raw_refresh_token, new_record = JwtService.issue_refresh_token!(
          user: user,
          family_id: token_record.family_id,
          user_agent: @user_agent,
          ip_address: @ip_address
        )
        token_record.revoke!(replaced_by_digest: new_record.token_digest)
        access_token = JwtService.encode_access_token(user)
      end

      if revoke_family_id
        # Reuse of a rotated/revoked token indicates potential theft: revoke entire token family.
        RefreshToken.where(family_id: revoke_family_id, revoked_at: nil)
                    .update_all(revoked_at: Time.current)
      end

      return failure_result if failure_result

      ServiceResult.ok(
        {
          user: user,
          access_token: access_token,
          refresh_token: new_raw_refresh_token
        },
        status: :ok
      )
    end
  end
end
