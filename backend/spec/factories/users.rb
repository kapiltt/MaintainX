FactoryBot.define do
  factory :user do
    first_name { Faker::Name.first_name }
    last_name { Faker::Name.last_name }
    sequence(:email) { |n| "user#{n}@maintainx.example.com" }
    password { "SecurePass123!" }
    password_confirmation { "SecurePass123!" }
    active { true }
    super_admin { false }

    trait :inactive do
      active { false }
    end

    trait :super_admin do
      super_admin { true }
    end
  end
end
