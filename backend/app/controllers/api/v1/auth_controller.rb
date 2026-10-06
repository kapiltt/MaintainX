module Api
  module V1
    class AuthController < ApplicationController
      REFRESH_COOKIE_NAME = :refresh_token

      before_action :authenticate_user!, only: %i[me]

      def register
        result = Authentication::RegisterService.new(
          params: register_params,
          user_agent: request.user_agent,
          ip_address: request.remote_ip
        ).call

        handle_auth_result(result)
      end

      def login
        result = Authentication::LoginService.new(
          email: login_params[:email],
          password: login_params[:password],
          user_agent: request.user_agent,
          ip_address: request.remote_ip
        ).call

        handle_auth_result(result)
      end

      def refresh
        raw_token = cookies[REFRESH_COOKIE_NAME].presence || params[:refresh_token].presence

        result = Authentication::RefreshTokenService.new(
          raw_refresh_token: raw_token,
          user_agent: request.user_agent,
          ip_address: request.remote_ip
        ).call

        if result.failure?
          clear_refresh_cookie
        end

        handle_auth_result(result)
      end

      def logout
        raw_token = cookies[REFRESH_COOKIE_NAME].presence || params[:refresh_token].presence
        access_payload = decode_optional_access_token

        Authentication::LogoutService.new(
          raw_refresh_token: raw_token,
          access_token_payload: access_payload
        ).call

        clear_refresh_cookie
        render_success({ message: "Logged out successfully" }, status: :ok)
      end

      def me
        memberships = current_user.organization_memberships.active.includes(:organization)
        organizations = memberships.map do |membership|
          OrganizationSerializer.new(membership.organization, current_user: current_user).as_json
        end

        render_success(
          {
            user: UserSerializer.new(current_user).as_json,
            organizations: organizations
          }
        )
      end

      private

      def register_params
        params.permit(:first_name, :last_name, :email, :password, :password_confirmation)
      end

      def login_params
        params.permit(:email, :password)
      end

      def handle_auth_result(result)
        if result.success?
          set_refresh_cookie(result.data[:refresh_token])
          render_success(
            {
              user: UserSerializer.new(result.data[:user]).as_json,
              access_token: result.data[:access_token],
              token_type: "Bearer",
              expires_in: Authentication::JwtService.access_ttl.to_i
            },
            status: result.status
          )
        else
          render_error(
            code: result.error_code,
            message: result.error_message,
            status: result.status,
            details: result.details
          )
        end
      end

      def set_refresh_cookie(raw_token)
        cookies[REFRESH_COOKIE_NAME] = {
          value: raw_token,
          httponly: true,
          secure: Rails.env.production?,
          same_site: :lax,
          path: "/api/v1/auth",
          expires: Authentication::JwtService.refresh_ttl.from_now
        }
      end

      def clear_refresh_cookie
        cookies.delete(
          REFRESH_COOKIE_NAME,
          path: "/api/v1/auth",
          httponly: true,
          secure: Rails.env.production?,
          same_site: :lax
        )
      end

      def decode_optional_access_token
        token = extract_bearer_token
        return nil if token.blank?

        Authentication::JwtService.decode_access_token(token)
      rescue JWT::DecodeError
        nil
      end
    end
  end
end
