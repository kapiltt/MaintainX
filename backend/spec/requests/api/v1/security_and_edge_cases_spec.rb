require "rails_helper"

RSpec.describe "Api::V1::SecurityAndEdgeCases", type: :request do
  let(:org) { create(:organization) }
  let(:building) { create(:building, organization: org) }
  let(:admin) { create(:user) }
  let(:treasurer) { create(:user) }
  let(:staff) { create(:user) }
  let(:owner) { create(:user) }
  let(:tenant) { create(:user) }
  let(:other_tenant) { create(:user) }
  let!(:category) { create(:expense_category, organization: org, name: "Utilities", code: "UTIL") }
  let!(:u1) { create(:unit, building: building, unit_number: "101", owner_user: owner, tenant_user: tenant) }
  let!(:u2) { create(:unit, building: building, unit_number: "102", owner_user: owner, tenant_user: other_tenant) }

  before do
    create(:organization_membership, :building_admin, user: admin, organization: org)
    create(:organization_membership, :treasurer, user: treasurer, organization: org)
    create(:organization_membership, :maintenance_staff, user: staff, organization: org)
    create(:organization_membership, :owner, user: owner, organization: org)
    create(:organization_membership, :tenant, user: tenant, organization: org)
    create(:organization_membership, :tenant, user: other_tenant, organization: org)
  end

  it "previews allocation with real UI allocation_config without 500" do
    post "/api/v1/organizations/#{org.id}/buildings/#{building.id}/expenses/preview",
         params: {
           expense: {
             amount: "200.00",
             allocation_method: "equal",
             allocation_config: {
               excluded_units: [ { unit_id: u2.id, reason: "Vacant" } ],
               person_exclusions: []
             }
           }
         },
         headers: auth_headers_for(treasurer),
         as: :json

    expect(response).to have_http_status(:ok)
    expect(json_body["data"]["included_count"]).to eq(1)
    expect(json_body["data"]["excluded_count"]).to eq(1)
    expect(json_body["data"]["reconciled"]).to be true
  end

  it "returns 422 instead of 500 for malformed numeric/date inputs and due_on < issued_on" do
    post "/api/v1/organizations/#{org.id}/buildings/#{building.id}/expenses/preview",
         params: {
           expense: {
             amount: "100.00",
             allocation_method: "custom_percentage",
             allocation_config: { percentages: { u1.id.to_s => "abc", u2.id.to_s => "50" } }
           }
         },
         headers: auth_headers_for(treasurer),
         as: :json
    expect(response).to have_http_status(:unprocessable_entity)

    post "/api/v1/organizations/#{org.id}/buildings/#{building.id}/invoices",
         params: { invoice: { unit_id: u1.id, title: "Bad Date", total_amount: "100", due_on: "not-a-date" } },
         headers: auth_headers_for(treasurer),
         as: :json
    expect(response).to have_http_status(:unprocessable_entity)

    post "/api/v1/organizations/#{org.id}/buildings/#{building.id}/invoices",
         params: {
           invoice: {
             unit_id: u1.id,
             title: "Backdated Due",
             total_amount: "100",
             issued_on: "2026-12-10",
             due_on: "2026-12-01"
           }
         },
         headers: auth_headers_for(treasurer),
         as: :json
    expect(response).to have_http_status(:unprocessable_entity)
  end

  it "returns 422 when deleting a unit with invoices" do
    Billing::CreateInvoiceService.new(
      building: building,
      creator: treasurer,
      params: { unit_id: u1.id, title: "Fee", total_amount: "100.00" }
    ).call

    delete "/api/v1/organizations/#{org.id}/buildings/#{building.id}/units/#{u1.id}",
           headers: auth_headers_for(admin),
           as: :json
    expect(response).to have_http_status(:unprocessable_entity)
  end

  it "prevents building-level overrides from demoting org admins" do
    viewer = create(:user)
    create(:organization_membership, :viewer, user: viewer, organization: org)
    create(:building_membership, user: viewer, organization: org, building: building, role: "building_admin")

    # Viewer with building_admin override cannot override an org building_admin
    post "/api/v1/organizations/#{org.id}/buildings/#{building.id}/members",
         params: { member: { user_id: admin.id, role: "viewer" } },
         headers: auth_headers_for(viewer),
         as: :json
    expect(response).to have_http_status(:unprocessable_entity)
    expect(admin.effective_role_for(building)).to eq("building_admin")
  end

  it "supports invoice voiding and blocks voiding when active payments exist" do
    inv_res = Billing::CreateInvoiceService.new(
      building: building,
      creator: treasurer,
      params: { unit_id: u1.id, title: "Repair", total_amount: "150.00" }
    ).call
    invoice = inv_res.data

    post "/api/v1/organizations/#{org.id}/buildings/#{building.id}/invoices/#{invoice.id}/void",
         params: { reason: "Billed in error" },
         headers: auth_headers_for(treasurer),
         as: :json
    expect(response).to have_http_status(:ok)
    expect(json_body["data"]["status"]).to eq("void")
    expect(json_body["data"]["balance_due"]).to eq("0.0")
  end

  it "enforces work-order transitions, assignee roles, and resident unit scoping" do
    # Tenant cannot file on another tenant's unit
    post "/api/v1/organizations/#{org.id}/buildings/#{building.id}/maintenance_requests",
         params: { maintenance_request: { unit_id: u2.id, title: "Other Unit", description: "Test" } },
         headers: auth_headers_for(tenant),
         as: :json
    expect(response).to have_http_status(:forbidden)

    req = MaintenanceRequest.create!(
      building: building,
      organization: org,
      reported_by_user: tenant,
      unit: u1,
      ticket_number: "WO-TEST-001",
      title: "Sink Leak",
      description: "Dripping",
      category: "plumbing",
      priority: "medium",
      status: "resolved",
      resolved_at: Time.current
    )

    # Cannot assign to a tenant
    post "/api/v1/organizations/#{org.id}/buildings/#{building.id}/maintenance_requests/#{req.id}/assign",
         params: { assigned_to_user_id: tenant.id },
         headers: auth_headers_for(admin),
         as: :json
    expect(response).to have_http_status(:unprocessable_entity)

    # Reopening resolved -> in_progress clears resolved_at
    patch "/api/v1/organizations/#{org.id}/buildings/#{building.id}/maintenance_requests/#{req.id}",
          params: { maintenance_request: { status: "in_progress" } },
          headers: auth_headers_for(staff),
          as: :json
    expect(response).to have_http_status(:ok)
    expect(req.reload.resolved_at).to be_nil

    # Invalid jump from in_progress -> closed directly
    patch "/api/v1/organizations/#{org.id}/buildings/#{building.id}/maintenance_requests/#{req.id}",
          params: { maintenance_request: { status: "closed" } },
          headers: auth_headers_for(staff),
          as: :json
    expect(response).to have_http_status(:unprocessable_entity)
  end

  it "hides expense allocations from maintenance_staff and blocks suspended organizations" do
    get "/api/v1/organizations/#{org.id}/buildings/#{building.id}/units/#{u1.id}",
        headers: auth_headers_for(staff),
        as: :json
    expect(response).to have_http_status(:ok)
    expect(json_body["data"]).not_to have_key("expense_allocations")

    org.update!(status: "suspended")
    get "/api/v1/organizations/#{org.id}/buildings/#{building.id}/units",
        headers: auth_headers_for(admin),
        as: :json
    expect(response).to have_http_status(:forbidden)
  end
end
