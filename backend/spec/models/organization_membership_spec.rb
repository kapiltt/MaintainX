require "rails_helper"

RSpec.describe OrganizationMembership, type: :model do
  subject { build(:organization_membership) }

  describe "associations" do
    it { is_expected.to belong_to(:user) }
    it { is_expected.to belong_to(:organization) }
  end

  describe "validations" do
    it { is_expected.to validate_inclusion_of(:role).in_array(OrganizationMembership::ROLES) }
    it { is_expected.to validate_inclusion_of(:status).in_array(OrganizationMembership::STATUSES) }
    it { is_expected.to validate_uniqueness_of(:user_id).scoped_to(:organization_id).with_message("is already a member of this organization") }
  end

  describe "database unique constraint" do
    it "prevents duplicate memberships at the database level" do
      membership = create(:organization_membership)
      duplicate = OrganizationMembership.new(
        user: membership.user,
        organization: membership.organization,
        role: "viewer",
        status: "active"
      )

      expect { duplicate.save!(validate: false) }.to raise_error(ActiveRecord::RecordNotUnique)
    end
  end
end
