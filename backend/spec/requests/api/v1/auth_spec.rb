require "rails_helper"

RSpec.describe "Api::V1::Auth", type: :request do
  describe "POST /api/v1/auth/register" do
    let(:valid_params) do
      {
        first_name: "Jane",
        last_name: "Doe",
        email: "jane.doe@example.com",
        password: "Password123!",
        password_confirmation: "Password123!"
      }
    end

    it "registers a user, returns access token, sets HttpOnly refresh cookie, and never exposes password" do
      post "/api/v1/auth/register", params: valid_params, as: :json

      expect(response).to have_http_status(:created)
      expect(json_body["success"]).to be true
      expect(json_body["data"]["access_token"]).to be_present
      expect(json_body["data"]["user"]["email"]).to eq("jane.doe@example.com")
      expect(json_body["data"]["user"]).not_to have_key("encrypted_password")
      expect(json_body["data"]["user"]).not_to have_key("password")
      expect(response.cookies["refresh_token"]).to be_present
    end

    it "returns 422 for invalid registration payload" do
      post "/api/v1/auth/register", params: valid_params.merge(email: "invalid"), as: :json

      expect(response).to have_http_status(:unprocessable_entity)
      expect(json_body["success"]).to be false
      expect(json_body["error"]["code"]).to eq("validation_error")
    end
  end

  describe "POST /api/v1/auth/login" do
    let!(:user) { create(:user, email: "alex@example.com", password: "Password123!", password_confirmation: "Password123!") }

    it "authenticates valid credentials" do
      post "/api/v1/auth/login", params: { email: "alex@example.com", password: "Password123!" }, as: :json

      expect(response).to have_http_status(:ok)
      expect(json_body["data"]["access_token"]).to be_present
      expect(response.cookies["refresh_token"]).to be_present
    end

    it "rejects invalid password with 401" do
      post "/api/v1/auth/login", params: { email: "alex@example.com", password: "WrongPassword" }, as: :json

      expect(response).to have_http_status(:unauthorized)
      expect(json_body["error"]["code"]).to eq("invalid_credentials")
    end

    it "rejects inactive user with 403" do
      user.update!(active: false)
      post "/api/v1/auth/login", params: { email: "alex@example.com", password: "Password123!" }, as: :json

      expect(response).to have_http_status(:forbidden)
      expect(json_body["error"]["code"]).to eq("account_inactive")
    end
  end

  describe "POST /api/v1/auth/refresh" do
    let!(:user) { create(:user, email: "refresh@example.com", password: "Password123!", password_confirmation: "Password123!") }

    it "rotates refresh token from cookie and returns a new access token" do
      post "/api/v1/auth/login", params: { email: "refresh@example.com", password: "Password123!" }, as: :json
      old_refresh_cookie = response.cookies["refresh_token"]

      post "/api/v1/auth/refresh", as: :json

      expect(response).to have_http_status(:ok)
      expect(json_body["data"]["access_token"]).to be_present
      expect(response.cookies["refresh_token"]).to be_present
      expect(response.cookies["refresh_token"]).not_to eq(old_refresh_cookie)
    end
  end

  describe "DELETE /api/v1/auth/logout" do
    let!(:user) { create(:user, email: "logout@example.com", password: "Password123!", password_confirmation: "Password123!") }

    it "revokes both refresh token and access token jti" do
      post "/api/v1/auth/login", params: { email: "logout@example.com", password: "Password123!" }, as: :json
      access_token = json_body["data"]["access_token"]

      delete "/api/v1/auth/logout", headers: { "Authorization" => "Bearer #{access_token}" }, as: :json
      expect(response).to have_http_status(:ok)

      get "/api/v1/auth/me", headers: { "Authorization" => "Bearer #{access_token}" }, as: :json
      expect(response).to have_http_status(:unauthorized)
      expect(json_body["error"]["code"]).to eq("token_revoked")

      post "/api/v1/auth/refresh", as: :json
      expect(response).to have_http_status(:unauthorized)
    end
  end

  describe "GET /api/v1/auth/me" do
    let(:user) { create(:user) }

    it "returns current user and memberships" do
      org = create(:organization, name: "Harbor View")
      create(:organization_membership, :treasurer, user: user, organization: org)

      get "/api/v1/auth/me", headers: auth_headers_for(user), as: :json

      expect(response).to have_http_status(:ok)
      expect(json_body["data"]["user"]["id"]).to eq(user.id)
      expect(json_body["data"]["organizations"].first["name"]).to eq("Harbor View")
      expect(json_body["data"]["organizations"].first["current_user_role"]).to eq("treasurer")
    end

    it "rejects expired JWT access token" do
      expired_payload = {
        sub: user.id,
        jti: SecureRandom.uuid,
        iat: 1.hour.ago.to_i,
        exp: 10.minutes.ago.to_i,
        type: "access"
      }
      expired_token = JWT.encode(expired_payload, Authentication::JwtService.secret_key, "HS256")

      get "/api/v1/auth/me", headers: { "Authorization" => "Bearer #{expired_token}" }, as: :json

      expect(response).to have_http_status(:unauthorized)
      expect(json_body["error"]["code"]).to eq("token_expired")
    end

    it "rejects malformed JWT token" do
      get "/api/v1/auth/me", headers: { "Authorization" => "Bearer invalid.jwt.token" }, as: :json

      expect(response).to have_http_status(:unauthorized)
      expect(json_body["error"]["code"]).to eq("invalid_token")
    end
  end
end
