FactoryBot.define do
  factory :organization_membership do
    user
    organization
    role { "viewer" }
    status { "active" }
    joined_at { Time.current }

    OrganizationMembership::ROLES.each do |role_name|
      trait role_name.to_sym do
        role { role_name }
      end
    end
  end
end
