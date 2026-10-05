module AuthHelper
  def auth_headers_for(user)
    token = Authentication::JwtService.encode_access_token(user)
    { "Authorization" => "Bearer #{token}" }
  end

  def json_body
    JSON.parse(response.body)
  end
end

RSpec.configure do |config|
  config.include AuthHelper, type: :request
end
