require "rails_helper"

RSpec.describe Building, type: :model do
  subject { build(:building) }

  describe "associations" do
    it { is_expected.to belong_to(:organization) }
    it { is_expected.to have_many(:regions).dependent(:destroy) }
    it { is_expected.to have_many(:wings).dependent(:destroy) }
    it { is_expected.to have_many(:floors).dependent(:destroy) }
    it { is_expected.to have_many(:units).dependent(:destroy) }
    it { is_expected.to have_many(:building_memberships).dependent(:destroy) }
  end

  describe "validations" do
    it { is_expected.to validate_presence_of(:name) }
    it { is_expected.to validate_inclusion_of(:building_type).in_array(Building::BUILDING_TYPES) }
    it { is_expected.to validate_inclusion_of(:status).in_array(Building::STATUSES) }
    it { is_expected.to validate_uniqueness_of(:code).scoped_to(:organization_id).case_insensitive }
  end
end
