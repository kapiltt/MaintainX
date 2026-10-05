class Rack::Attack
  Rack::Attack.cache.store = ActiveSupport::Cache::MemoryStore.new if Rails.env.test?

  # Throttle login attempts by IP address (10 requests per minute)
  throttle("auth/login/ip", limit: 10, period: 60.seconds) do |req|
    req.ip if req.path == "/api/v1/auth/login" && req.post?
  end

  # Throttle login attempts by email (5 requests per minute)
  throttle("auth/login/email", limit: 5, period: 60.seconds) do |req|
    if req.path == "/api/v1/auth/login" && req.post?
      begin
        body = JSON.parse(req.body.read)
        req.body.rewind
        body.dig("email")&.to_s&.downcase&.strip
      rescue JSON::ParserError
        nil
      end
    end
  end

  # Throttle registration by IP (5 requests per minute)
  throttle("auth/register/ip", limit: 5, period: 60.seconds) do |req|
    req.ip if req.path == "/api/v1/auth/register" && req.post?
  end

  # Throttle refresh token requests by IP (20 requests per minute)
  throttle("auth/refresh/ip", limit: 20, period: 60.seconds) do |req|
    req.ip if req.path == "/api/v1/auth/refresh" && req.post?
  end

  self.throttled_responder = lambda do |request|
    match_data = request.env["rack.attack.match_data"] || {}
    retry_after = (match_data[:period] || 60).to_i
    [
      429,
      {
        "Content-Type" => "application/json",
        "Retry-After" => retry_after.to_s
      },
      [
        {
          success: false,
          error: {
            code: "rate_limited",
            message: "Too many requests. Please try again later.",
            retry_after: retry_after
          }
        }.to_json
      ]
    ]
  end
end
