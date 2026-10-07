require "rails_helper"

RSpec.describe OrganizationPolicy, type: :policy do
  let(:org) { create(:organization) }
  let(:other_org) { create(:organization) }

  describe "permissions by role" do
    it "allows building_admin to show and update" do
      user = create(:user)
      create(:organization_membership, :building_admin, user: user, organization: org)

      policy = described_class.new(user, org)
      expect(policy.show?).to be true
      expect(policy.update?).to be true
    end

    %w[treasurer owner tenant viewer maintenance_staff].each do |role|
      it "allows #{role} to show but not update" do
        user = create(:user)
        create(:organization_membership, role.to_sym, user: user, organization: org)

        policy = described_class.new(user, org)
        expect(policy.show?).to be true
        expect(policy.update?).to be false
      end
    end

    it "denies non-members from showing or updating" do
      user = create(:user)
      create(:organization_membership, :building_admin, user: user, organization: other_org)

      policy = described_class.new(user, org)
      expect(policy.show?).to be false
      expect(policy.update?).to be false
    end

    it "allows super_admin to access any organization" do
      admin = create(:user, :super_admin)

      policy = described_class.new(admin, org)
      expect(policy.show?).to be true
      expect(policy.update?).to be true
    end
  end

  describe "Scope" do
    it "returns only organizations where user has an active membership" do
      user = create(:user)
      create(:organization_membership, :viewer, user: user, organization: org)
      create(:organization_membership, :viewer, user: user, organization: other_org, status: "suspended")
      unrelated_org = create(:organization)

      resolved = OrganizationPolicy::Scope.new(user, Organization.all).resolve
      expect(resolved).to contain_exactly(org)
      expect(resolved).not_to include(other_org, unrelated_org)
    end
  end
end
