require "rails_helper"

RSpec.describe "Api::V1::Organizations", type: :request do
  let(:admin) { create(:user) }
  let(:outsider) { create(:user) }
  let(:tenant) { create(:user) }
  let(:viewer) { create(:user) }

  describe "POST /api/v1/organizations" do
    it "creates an organization and assigns creator as building_admin" do
      post "/api/v1/organizations",
           params: { organization: { name: "Maple Heights HOA" } },
           headers: auth_headers_for(admin),
           as: :json

      expect(response).to have_http_status(:created)
      expect(json_body["data"]["name"]).to eq("Maple Heights HOA")
      expect(json_body["data"]["slug"]).to eq("maple-heights-hoa")
      expect(json_body["data"]["current_user_role"]).to eq("building_admin")
    end
  end

  describe "GET /api/v1/organizations" do
    it "returns only organizations the authenticated user belongs to" do
      my_org = create(:organization, name: "My Org")
      other_org = create(:organization, name: "Secret Org")
      create(:organization_membership, :owner, user: admin, organization: my_org)
      create(:organization_membership, :building_admin, user: outsider, organization: other_org)

      get "/api/v1/organizations", headers: auth_headers_for(admin), as: :json

      expect(response).to have_http_status(:ok)
      names = json_body["data"].map { |o| o["name"] }
      expect(names).to eq([ "My Org" ])
    end
  end

  describe "Cross-organization isolation (IDOR prevention)" do
    let(:org_a) { create(:organization, name: "Org A") }
    let(:org_b) { create(:organization, name: "Org B") }

    before do
      create(:organization_membership, :building_admin, user: admin, organization: org_a)
      create(:organization_membership, :building_admin, user: outsider, organization: org_b)
    end

    it "prevents a user from accessing another organization by changing :id" do
      get "/api/v1/organizations/#{org_b.id}", headers: auth_headers_for(admin), as: :json
      expect(response).to have_http_status(:forbidden)
    end

    it "prevents a user from updating another organization" do
      patch "/api/v1/organizations/#{org_b.id}",
            params: { organization: { name: "Hacked" } },
            headers: auth_headers_for(admin),
            as: :json
      expect(response).to have_http_status(:forbidden)
      expect(org_b.reload.name).to eq("Org B")
    end

    it "prevents a user from listing or adding members to another organization" do
      get "/api/v1/organizations/#{org_b.id}/members", headers: auth_headers_for(admin), as: :json
      expect(response).to have_http_status(:forbidden)

      post "/api/v1/organizations/#{org_b.id}/members",
           params: { member: { email: admin.email, role: "building_admin" } },
           headers: auth_headers_for(admin),
           as: :json
      expect(response).to have_http_status(:forbidden)
    end

    it "prevents updating a membership from org_b via org_a URL" do
      org_b_membership = outsider.membership_for(org_b)

      patch "/api/v1/organizations/#{org_a.id}/members/#{org_b_membership.id}",
            params: { member: { role: "viewer" } },
            headers: auth_headers_for(admin),
            as: :json

      expect(response).to have_http_status(:not_found)
    end
  end

  describe "Role-based authorization & membership management" do
    let(:org) { create(:organization) }

    before do
      create(:organization_membership, :building_admin, user: admin, organization: org)
      create(:organization_membership, :tenant, user: tenant, organization: org)
      create(:organization_membership, :viewer, user: viewer, organization: org)
    end

    it "allows building_admin to add and update members" do
      new_user = create(:user, email: "staff@example.com")

      post "/api/v1/organizations/#{org.id}/members",
           params: { member: { email: new_user.email, role: "maintenance_staff" } },
           headers: auth_headers_for(admin),
           as: :json

      expect(response).to have_http_status(:created)
      membership_id = json_body["data"]["id"]
      expect(json_body["data"]["role"]).to eq("maintenance_staff")

      patch "/api/v1/organizations/#{org.id}/members/#{membership_id}",
            params: { member: { role: "treasurer" } },
            headers: auth_headers_for(admin),
            as: :json

      expect(response).to have_http_status(:ok)
      expect(json_body["data"]["role"]).to eq("treasurer")
    end

    it "allows viewer to read members but forbids adding members" do
      get "/api/v1/organizations/#{org.id}/members", headers: auth_headers_for(viewer), as: :json
      expect(response).to have_http_status(:ok)

      new_user = create(:user)
      post "/api/v1/organizations/#{org.id}/members",
           params: { member: { email: new_user.email, role: "tenant" } },
           headers: auth_headers_for(viewer),
           as: :json
      expect(response).to have_http_status(:forbidden)
    end

    it "forbids tenant from listing members or updating organization" do
      get "/api/v1/organizations/#{org.id}/members", headers: auth_headers_for(tenant), as: :json
      expect(response).to have_http_status(:forbidden)

      patch "/api/v1/organizations/#{org.id}",
            params: { organization: { name: "New Name" } },
            headers: auth_headers_for(tenant),
            as: :json
      expect(response).to have_http_status(:forbidden)
    end
  end
end
