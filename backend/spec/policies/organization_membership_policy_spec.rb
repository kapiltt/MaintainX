require "rails_helper"

RSpec.describe OrganizationMembershipPolicy, type: :policy do
  let(:org) { create(:organization) }
  let(:membership_record) { OrganizationMembership.new(organization: org) }

  it "allows building_admin to index, create, and update members" do
    user = create(:user)
    create(:organization_membership, :building_admin, user: user, organization: org)

    policy = described_class.new(user, membership_record)
    expect(policy.index?).to be true
    expect(policy.create?).to be true
    expect(policy.update?).to be true
  end

  %w[treasurer owner viewer].each do |role|
    it "allows #{role} to index members but not create or update" do
      user = create(:user)
      create(:organization_membership, role.to_sym, user: user, organization: org)

      policy = described_class.new(user, membership_record)
      expect(policy.index?).to be true
      expect(policy.create?).to be false
      expect(policy.update?).to be false
    end
  end

  %w[tenant maintenance_staff].each do |role|
    it "denies #{role} from indexing, creating, or updating members" do
      user = create(:user)
      create(:organization_membership, role.to_sym, user: user, organization: org)

      policy = described_class.new(user, membership_record)
      expect(policy.index?).to be false
      expect(policy.create?).to be false
      expect(policy.update?).to be false
    end
  end
end
