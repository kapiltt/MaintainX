FactoryBot.define do
  factory :building do
    organization
    sequence(:name) { |n| "Building #{n}" }
    sequence(:code) { |n| "BLDG-#{n}" }
    building_type { "residential" }
    status { "active" }
    total_area_sqft { 0 }
  end

  factory :region do
    building
    organization { building.organization }
    sequence(:name) { |n| "Region #{n}" }
    sequence(:code) { |n| "REG-#{n}" }
  end

  factory :wing do
    building
    organization { building.organization }
    sequence(:name) { |n| "Wing #{n}" }
    sequence(:code) { |n| "WNG-#{n}" }
  end

  factory :floor do
    building
    organization { building.organization }
    sequence(:floor_number) { |n| n }
    name { "Floor #{floor_number}" }
  end

  factory :unit do
    building
    organization { building.organization }
    sequence(:unit_number) { |n| "U-#{100 + n}" }
    unit_type { "apartment" }
    area_sqft { BigDecimal("1250.50") }
    occupancy_status { "occupied" }
    billable { true }
  end

  factory :building_membership do
    building
    organization { building.organization }
    user
    role { "viewer" }
    status { "active" }
  end
end
