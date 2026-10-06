module Authentication
  class LoginService
    def initialize(email:, password:, user_agent: nil, ip_address: nil)
      @email = email.to_s.strip.downcase
      @password = password.to_s
      @user_agent = user_agent
      @ip_address = ip_address
    end

    def call
      user = User.find_by(email: @email)

      unless user&.valid_password?(@password)
        return ServiceResult.fail(
          error_code: "invalid_credentials",
          error_message: "Invalid email or password",
          status: :unauthorized
        )
      end

      unless user.active?
        return ServiceResult.fail(
          error_code: "account_inactive",
          error_message: "Your account has been deactivated",
          status: :forbidden
        )
      end

      access_token = JwtService.encode_access_token(user)
      raw_refresh_token, = JwtService.issue_refresh_token!(
        user: user,
        user_agent: @user_agent,
        ip_address: @ip_address
      )

      ServiceResult.ok(
        {
          user: user,
          access_token: access_token,
          refresh_token: raw_refresh_token
        },
        status: :ok
      )
    end
  end
end
