FactoryBot.define do
  factory :expense_category do
    organization
    sequence(:name) { |n| "Category #{n}" }
    sequence(:code) { |n| "CAT_#{n}" }
    active { true }
  end

  factory :expense do
    building
    organization { building.organization }
    expense_category { association(:expense_category, organization: organization) }
    created_by_user { association(:user) }
    title { "Elevator Annual Maintenance" }
    description { "Routine inspection and lubrication" }
    amount { BigDecimal("1000.00") }
    currency { "USD" }
    expense_date { Date.current }
    allocation_method { "equal" }
    allocation_config { {} }
    status { "draft" }
  end
end
