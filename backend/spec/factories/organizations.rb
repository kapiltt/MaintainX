FactoryBot.define do
  factory :organization do
    sequence(:name) { |n| "Tower #{n} Properties" }
    sequence(:slug) { |n| "tower-#{n}-properties" }
    status { "active" }
  end
end
