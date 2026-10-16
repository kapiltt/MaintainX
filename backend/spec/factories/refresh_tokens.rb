FactoryBot.define do
  factory :refresh_token do
    user
    token_digest { RefreshToken.digest(SecureRandom.urlsafe_base64(32)) }
    family_id { SecureRandom.uuid }
    expires_at { 7.days.from_now }
    revoked_at { nil }
  end
end
