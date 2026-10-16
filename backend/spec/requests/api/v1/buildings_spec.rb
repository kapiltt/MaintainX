require "rails_helper"

RSpec.describe "Api::V1::Buildings and Units", type: :request do
  let(:org) { create(:organization) }
  let(:other_org) { create(:organization) }
  let(:admin) { create(:user) }
  let(:viewer) { create(:user) }
  let(:outsider) { create(:user) }

  before do
    create(:organization_membership, :building_admin, user: admin, organization: org)
    create(:organization_membership, :viewer, user: viewer, organization: org)
    create(:organization_membership, :building_admin, user: outsider, organization: other_org)
  end

  describe "POST /api/v1/organizations/:organization_id/buildings" do
    it "allows building_admin to create a building" do
      post "/api/v1/organizations/#{org.id}/buildings",
           params: {
             building: {
               name: "Skyline Tower A",
               code: "SKY-A",
               building_type: "mixed_use",
               city: "Austin"
             }
           },
           headers: auth_headers_for(admin),
           as: :json

      expect(response).to have_http_status(:created)
      expect(json_body["data"]["name"]).to eq("Skyline Tower A")
      expect(json_body["data"]["code"]).to eq("SKY-A")
    end

    it "forbids viewer from creating a building" do
      post "/api/v1/organizations/#{org.id}/buildings",
           params: { building: { name: "Unauthorized Tower" } },
           headers: auth_headers_for(viewer),
           as: :json

      expect(response).to have_http_status(:forbidden)
    end
  end

  describe "Structure, Units, and Area Calculation" do
    let(:building) { create(:building, organization: org) }

    it "creates regions, wings, floors, and units of different types and updates total_area_sqft" do
      post "/api/v1/organizations/#{org.id}/buildings/#{building.id}/regions",
           params: { region: { name: "North Block", code: "NB" } },
           headers: auth_headers_for(admin),
           as: :json
      expect(response).to have_http_status(:created)
      region_id = json_body["data"]["id"]

      post "/api/v1/organizations/#{org.id}/buildings/#{building.id}/wings",
           params: { wing: { name: "East Wing", code: "EW" } },
           headers: auth_headers_for(admin),
           as: :json
      expect(response).to have_http_status(:created)
      wing_id = json_body["data"]["id"]

      post "/api/v1/organizations/#{org.id}/buildings/#{building.id}/floors",
           params: { floor: { name: "First Floor", floor_number: 1, wing_id: wing_id } },
           headers: auth_headers_for(admin),
           as: :json
      expect(response).to have_http_status(:created)
      floor_id = json_body["data"]["id"]

      post "/api/v1/organizations/#{org.id}/buildings/#{building.id}/units",
           params: {
             unit: {
               unit_number: "E-101",
               unit_type: "apartment",
               area_sqft: "1100.25",
               occupancy_status: "occupied",
               billable: true,
               floor_id: floor_id,
               wing_id: wing_id,
               region_id: region_id
             }
           },
           headers: auth_headers_for(admin),
           as: :json
      expect(response).to have_http_status(:created)

      post "/api/v1/organizations/#{org.id}/buildings/#{building.id}/units",
           params: {
             unit: {
               unit_number: "P-01",
               unit_type: "parking",
               area_sqft: "150.75",
               occupancy_status: "occupied",
               billable: true
             }
           },
           headers: auth_headers_for(admin),
           as: :json
      expect(response).to have_http_status(:created)

      expect(BigDecimal(building.reload.total_area_sqft.to_s)).to eq(BigDecimal("1251.00"))
    end
  end

  describe "Building-specific role overrides & cross-org isolation" do
    let(:building) { create(:building, organization: org) }

    it "allows a viewer at org level to manage a building when assigned building_admin on that building" do
      post "/api/v1/organizations/#{org.id}/buildings/#{building.id}/members",
           params: { member: { email: viewer.email, role: "building_admin" } },
           headers: auth_headers_for(admin),
           as: :json
      expect(response).to have_http_status(:created)

      post "/api/v1/organizations/#{org.id}/buildings/#{building.id}/units",
           params: {
             unit: {
               unit_number: "HALL-1",
               unit_type: "hall",
               area_sqft: "2500.00",
               occupancy_status: "vacant",
               billable: false
             }
           },
           headers: auth_headers_for(viewer),
           as: :json
      expect(response).to have_http_status(:created)
    end

    it "blocks cross-organization access to buildings and units" do
      get "/api/v1/organizations/#{org.id}/buildings/#{building.id}/units",
          headers: auth_headers_for(outsider),
          as: :json
      expect(response).to have_http_status(:forbidden)
    end

    it "restricts owner and tenant to only buildings and units assigned to them" do
      resident_building = create(:building, organization: org, name: "Resident Tower")
      other_building = create(:building, organization: org, name: "Commercial Hub")
      my_unit = create(:unit, building: resident_building, unit_number: "101")
      neighbor_unit = create(:unit, building: resident_building, unit_number: "102")

      tenant_user = create(:user)
      create(:organization_membership, :tenant, user: tenant_user, organization: org)
      my_unit.update!(tenant_user: tenant_user)

      get "/api/v1/organizations/#{org.id}/buildings", headers: auth_headers_for(tenant_user), as: :json
      expect(response).to have_http_status(:ok)
      expect(json_body["data"].map { |b| b["id"] }).to eq([ resident_building.id ])

      get "/api/v1/organizations/#{org.id}/buildings/#{other_building.id}", headers: auth_headers_for(tenant_user), as: :json
      expect(response).to have_http_status(:forbidden)

      get "/api/v1/organizations/#{org.id}/buildings/#{resident_building.id}/units", headers: auth_headers_for(tenant_user), as: :json
      expect(response).to have_http_status(:ok)
      expect(json_body["data"].map { |u| u["id"] }).to eq([ my_unit.id ])

      get "/api/v1/organizations/#{org.id}/buildings/#{resident_building.id}/units/#{neighbor_unit.id}",
          headers: auth_headers_for(tenant_user),
          as: :json
      expect(response).to have_http_status(:forbidden)
    end
  end
end
