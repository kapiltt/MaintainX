require "rails_helper"

RSpec.describe Authentication::RefreshTokenService do
  let(:user) { create(:user) }

  describe "#call" do
    it "rotates a valid refresh token and revokes the previous token" do
      raw_token, record = Authentication::JwtService.issue_refresh_token!(user: user)

      result = described_class.new(raw_refresh_token: raw_token).call

      expect(result).to be_success
      expect(result.data[:access_token]).to be_present
      expect(result.data[:refresh_token]).to be_present
      expect(result.data[:refresh_token]).not_to eq(raw_token)
      expect(record.reload.revoked_at).to be_present
    end

    it "revokes the entire token family when a revoked token is reused" do
      raw_token1, = Authentication::JwtService.issue_refresh_token!(user: user)
      first_rotation = described_class.new(raw_refresh_token: raw_token1).call
      raw_token2 = first_rotation.data[:refresh_token]

      reuse_attempt = described_class.new(raw_refresh_token: raw_token1).call

      expect(reuse_attempt).to be_failure
      expect(reuse_attempt.error_code).to eq("refresh_token_reused")
      expect(RefreshToken.find_by(token_digest: RefreshToken.digest(raw_token2)).revoked_at).to be_present
    end

    it "rejects an expired refresh token" do
      raw_token = SecureRandom.urlsafe_base64(32)
      create(:refresh_token, user: user, token_digest: RefreshToken.digest(raw_token), expires_at: 1.minute.ago)

      result = described_class.new(raw_refresh_token: raw_token).call

      expect(result).to be_failure
      expect(result.error_code).to eq("refresh_token_expired")
    end
  end
end
