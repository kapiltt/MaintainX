require "rails_helper"

RSpec.describe Unit, type: :model do
  subject { build(:unit) }

  describe "validations" do
    it { is_expected.to validate_presence_of(:unit_number) }
    it { is_expected.to validate_inclusion_of(:unit_type).in_array(Unit::UNIT_TYPES) }
    it { is_expected.to validate_inclusion_of(:occupancy_status).in_array(Unit::OCCUPANCY_STATUSES) }
    it { is_expected.to validate_uniqueness_of(:unit_number).scoped_to(:building_id).case_insensitive }
  end

  it "prevents linking a floor from a different building" do
    building_a = create(:building)
    building_b = create(:building, organization: building_a.organization)
    floor_b = create(:floor, building: building_b)

    unit = build(:unit, building: building_a, floor: floor_b)
    expect(unit).not_to be_valid
    expect(unit.errors[:floor_id]).to include("must belong to the same building")
  end
end
