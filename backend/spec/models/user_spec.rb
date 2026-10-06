require "rails_helper"

RSpec.describe User, type: :model do
  subject { build(:user) }

  describe "associations" do
    it { is_expected.to have_many(:organization_memberships).dependent(:destroy) }
    it { is_expected.to have_many(:organizations).through(:organization_memberships) }
    it { is_expected.to have_many(:refresh_tokens).dependent(:destroy) }
  end

  describe "validations" do
    it { is_expected.to validate_presence_of(:first_name) }
    it { is_expected.to validate_presence_of(:last_name) }
    it { is_expected.to validate_presence_of(:email) }
    it { is_expected.to validate_uniqueness_of(:email).case_insensitive }
  end

  describe "#full_name" do
    it "returns first and last name" do
      user = build(:user, first_name: "Ada", last_name: "Lovelace")
      expect(user.full_name).to eq("Ada Lovelace")
    end
  end

  describe "multi-organization roles" do
    it "supports different roles across different organizations" do
      user = create(:user)
      org1 = create(:organization)
      org2 = create(:organization)

      create(:organization_membership, :building_admin, user: user, organization: org1)
      create(:organization_membership, :tenant, user: user, organization: org2)

      expect(user.role_for(org1)).to eq("building_admin")
      expect(user.role_for(org2)).to eq("tenant")
    end
  end
end
