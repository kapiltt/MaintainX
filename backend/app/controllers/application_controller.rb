class ApplicationController < ActionController::API
  include ActionController::Cookies
  include Pundit::Authorization

  rescue_from Pundit::NotAuthorizedError, with: :handle_forbidden
  rescue_from ActiveRecord::RecordNotFound, with: :handle_not_found
  rescue_from ActionController::ParameterMissing, with: :handle_bad_request
  rescue_from ActiveRecord::RecordNotDestroyed, with: :handle_record_not_destroyed
  rescue_from ActiveRecord::RecordNotUnique, with: :handle_record_not_unique
  rescue_from ActiveRecord::RangeError, Date::Error, FloatDomainError, ArgumentError, with: :handle_invalid_input

  attr_reader :current_user, :current_token_payload

  private

  def authenticate_user!
    token = extract_bearer_token
    if token.blank?
      return render_error(
        code: "unauthorized",
        message: "Authentication token is required",
        status: :unauthorized
      )
    end

    payload = Authentication::JwtService.decode_access_token(token)
    user = User.find_by(id: payload["sub"])

    if user.nil? || !user.active?
      return render_error(
        code: "unauthorized",
        message: "User account is invalid or inactive",
        status: :unauthorized
      )
    end

    @current_user = user
    @current_token_payload = payload
  rescue JWT::ExpiredSignature
    render_error(
      code: "token_expired",
      message: "Access token has expired",
      status: :unauthorized
    )
  rescue Authentication::JwtService::RevokedTokenError
    render_error(
      code: "token_revoked",
      message: "Access token has been revoked",
      status: :unauthorized
    )
  rescue JWT::DecodeError
    render_error(
      code: "invalid_token",
      message: "Invalid authentication token",
      status: :unauthorized
    )
  end

  def extract_bearer_token
    header = request.headers["Authorization"].to_s
    return nil unless header.start_with?("Bearer ")

    header.delete_prefix("Bearer ").strip
  end

  def render_success(data, status: :ok, meta: nil)
    body = { success: true, data: data }
    body[:meta] = meta if meta.present?
    render json: body, status: status
  end

  def render_error(code:, message:, status: :bad_request, details: nil)
    error_payload = { code: code, message: message }
    error_payload[:details] = details if details.present?
    render json: { success: false, error: error_payload }, status: status
  end

  def render_service_result(result, serializer: nil)
    if result.success?
      payload = serializer ? serializer.call(result.data) : result.data
      render_success(payload, status: result.status)
    else
      render_error(
        code: result.error_code,
        message: result.error_message,
        status: result.status,
        details: result.details
      )
    end
  end

  def handle_forbidden
    render_error(
      code: "forbidden",
      message: "You are not authorized to perform this action",
      status: :forbidden
    )
  end

  def handle_not_found
    render_error(
      code: "not_found",
      message: "Requested resource was not found",
      status: :not_found
    )
  end

  def handle_bad_request(exception)
    render_error(
      code: "bad_request",
      message: exception.message,
      status: :bad_request
    )
  end

  def handle_record_not_destroyed(exception)
    message = exception.record&.errors&.full_messages&.to_sentence.presence || exception.message
    render_error(
      code: "cannot_delete",
      message: message,
      status: :unprocessable_entity
    )
  end

  def handle_record_not_unique(_exception)
    render_error(
      code: "duplicate_record",
      message: "A matching record already exists",
      status: :unprocessable_entity
    )
  end

  def handle_invalid_input(exception)
    render_error(
      code: "invalid_input",
      message: exception.message,
      status: :unprocessable_entity
    )
  end
end
