# Idempotent demo seed data for MaintainX.
# Run with: bin/rails db:seed

ActiveJob::Base.queue_adapter = :inline

org = Organization.find_or_create_by!(slug: "horizon-estates") do |o|
  o.name = "Horizon Estates"
  o.status = "active"
end

seed_users = [
  { email: "admin@horizon.test", first_name: "Alex", last_name: "Rivera", role: "building_admin" },
  { email: "treasurer@horizon.test", first_name: "Priya", last_name: "Sharma", role: "treasurer" },
  { email: "owner@horizon.test", first_name: "Vikram", last_name: "Patel", role: "owner" },
  { email: "tenant@horizon.test", first_name: "Maya", last_name: "Lin", role: "tenant" },
  { email: "staff@horizon.test", first_name: "Sam", last_name: "Kumar", role: "maintenance_staff" }
].each_with_object({}) do |spec, map|
  user = User.find_or_create_by!(email: spec[:email]) do |u|
    u.first_name = spec[:first_name]
    u.last_name = spec[:last_name]
    u.password = "Password123!"
    u.password_confirmation = "Password123!"
    u.active = true
  end
  OrganizationMembership.find_or_create_by!(organization: org, user: user) do |m|
    m.role = spec[:role]
    m.status = "active"
    m.joined_at = Time.current
  end
  map[spec[:role]] = user
end

admin = seed_users.fetch("building_admin")
owner = seed_users.fetch("owner")
tenant = seed_users.fetch("tenant")

building = org.buildings.find_or_create_by!(code: "HZ-TOWER-A") do |b|
  b.name = "Horizon Tower A"
  b.building_type = "residential"
  b.address_line_1 = "100 Horizon Way"
  b.city = "Bengaluru"
  b.state = "KA"
  b.postal_code = "560001"
  b.country = "India"
  b.status = "active"
end

f1 = building.floors.find_or_create_by!(floor_number: 1) { |f| f.organization = org; f.name = "First Floor" }
f2 = building.floors.find_or_create_by!(floor_number: 2) { |f| f.organization = org; f.name = "Second Floor" }

[
  { unit_number: "101", floor: f1, area_sqft: 1200, occupants_count: 3, owner_user: owner, tenant_user: tenant },
  { unit_number: "102", floor: f1, area_sqft: 1000, occupants_count: 2, owner_user: owner, tenant_user: nil },
  { unit_number: "201", floor: f2, area_sqft: 1400, occupants_count: 4, owner_user: owner, tenant_user: tenant }
].each do |spec|
  u = building.units.find_or_initialize_by(unit_number: spec[:unit_number])
  u.assign_attributes(
    organization: org,
    unit_type: "apartment",
    floor: spec[:floor],
    area_sqft: spec[:area_sqft],
    occupants_count: spec[:occupants_count],
    occupancy_status: "occupied",
    billable: true,
    owner_user: spec[:owner_user],
    tenant_user: spec[:tenant_user]
  )
  u.save!
end

building.update!(total_area_sqft: building.units.sum(:area_sqft))

cat = org.expense_categories.find_or_create_by!(code: "UTIL") do |c|
  c.name = "Utilities"
  c.active = true
end

exp = building.expenses.find_by(title: "Demo Water & Electricity")
unless exp
  exp = building.expenses.create!(
    organization: org,
    expense_category: cat,
    created_by_user: admin,
    title: "Demo Water & Electricity",
    amount: BigDecimal("9000.00"),
    currency: "INR",
    expense_date: Date.current,
    allocation_method: "area_based",
    status: "draft"
  )
  Expenses::PublishExpenseService.new(expense: exp, publisher: admin).call
  Billing::GenerateInvoicesFromExpenseService.new(expense: exp.reload, creator: admin).call
end
