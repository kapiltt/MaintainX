require "rails_helper"

RSpec.describe BuildingPolicy, type: :policy do
  let(:org) { create(:organization) }
  let(:building_a) { create(:building, organization: org) }
  let(:building_b) { create(:building, organization: org) }
  let(:user) { create(:user) }

  it "uses building-level role override over organization-level role" do
    create(:organization_membership, :viewer, user: user, organization: org)
    create(:building_membership, building: building_a, organization: org, user: user, role: "building_admin")
    create(:building_membership, building: building_b, organization: org, user: user, role: "tenant")

    policy_a = described_class.new(user, building_a)
    policy_b = described_class.new(user, building_b)

    expect(policy_a.manage_units?).to be true
    expect(policy_a.manage_structure?).to be true
    expect(policy_a.manage_members?).to be true

    expect(policy_b.show?).to be true
    expect(policy_b.manage_units?).to be false
    expect(policy_b.read_members?).to be false
  end

  it "denies access to users outside the organization" do
    other_org = create(:organization)
    create(:organization_membership, :building_admin, user: user, organization: other_org)

    policy = described_class.new(user, building_a)
    expect(policy.show?).to be false
    expect(policy.manage_units?).to be false
  end
end
