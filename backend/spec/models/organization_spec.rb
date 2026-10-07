require "rails_helper"

RSpec.describe Organization, type: :model do
  subject { build(:organization) }

  describe "associations" do
    it { is_expected.to have_many(:organization_memberships).dependent(:destroy) }
    it { is_expected.to have_many(:users).through(:organization_memberships) }
  end

  describe "validations" do
    it { is_expected.to validate_presence_of(:name) }
    it { is_expected.to validate_uniqueness_of(:slug).case_insensitive }
    it { is_expected.to validate_inclusion_of(:status).in_array(Organization::STATUSES) }
  end

  describe "slug generation" do
    it "generates a unique slug from name when slug is omitted" do
      org1 = create(:organization, name: "Sunset Towers", slug: nil)
      org2 = create(:organization, name: "Sunset Towers", slug: nil)

      expect(org1.slug).to eq("sunset-towers")
      expect(org2.slug).to eq("sunset-towers-2")
    end
  end
end
