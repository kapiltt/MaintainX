module Authentication
  class RegisterService
    def initialize(params:, user_agent: nil, ip_address: nil)
      @params = params
      @user_agent = user_agent
      @ip_address = ip_address
    end

    def call
      user = nil
      access_token = nil
      raw_refresh_token = nil

      ActiveRecord::Base.transaction do
        user = User.new(
          first_name: @params[:first_name],
          last_name: @params[:last_name],
          email: @params[:email],
          password: @params[:password],
          password_confirmation: @params[:password_confirmation],
          active: true,
          super_admin: false
        )

        unless user.save
          return ServiceResult.fail(
            error_code: "validation_error",
            error_message: "Registration failed",
            status: :unprocessable_entity,
            details: user.errors.messages
          )
        end

        access_token = JwtService.encode_access_token(user)
        raw_refresh_token, = JwtService.issue_refresh_token!(
          user: user,
          user_agent: @user_agent,
          ip_address: @ip_address
        )
      end

      WelcomeEmailJob.perform_later(user.id)

      ServiceResult.ok(
        {
          user: user,
          access_token: access_token,
          refresh_token: raw_refresh_token
        },
        status: :created
      )
    end
  end
end
