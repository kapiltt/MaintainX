require "rails_helper"

RSpec.describe Expenses::AllocationCalculator do
  let(:org) { create(:organization) }
  let(:building) { create(:building, organization: org) }
  let(:floor1) { create(:floor, building: building, floor_number: 1, name: "Floor 1") }
  let(:floor2) { create(:floor, building: building, floor_number: 2, name: "Floor 2") }
  let(:region_north) { create(:region, building: building, name: "North", code: "N") }
  let(:region_south) { create(:region, building: building, name: "South", code: "S") }

  let!(:u1) { create(:unit, building: building, unit_number: "A-101", area_sqft: BigDecimal("1000"), floor: floor1, region: region_north) }
  let!(:u2) { create(:unit, building: building, unit_number: "A-102", area_sqft: BigDecimal("2000"), floor: floor1, region: region_south) }
  let!(:u3) { create(:unit, building: building, unit_number: "A-201", area_sqft: BigDecimal("1000"), floor: floor2, region: region_north) }
  let!(:common) { create(:unit, building: building, unit_number: "GYM-1", unit_type: "common_facility", area_sqft: BigDecimal("500"), billable: false) }

  it "distributes equally with exact penny reconciliation and excludes non-billable units" do
    result = described_class.new(
      building: building,
      amount: "100.00",
      allocation_method: "equal"
    ).call

    expect(result).to be_success
    expect(result.data[:reconciled]).to be true
    expect(result.data[:included_count]).to eq(3)
    expect(result.data[:excluded_count]).to eq(1)
    expect(result.data[:allocated_total]).to eq(BigDecimal("100.00"))

    amounts = result.data[:allocations].select { |r| r[:included] }.map { |r| r[:amount] }
    expect(amounts).to match_array([ BigDecimal("33.34"), BigDecimal("33.33"), BigDecimal("33.33") ])

    excluded = result.data[:allocations].find { |r| r[:unit].id == common.id }
    expect(excluded[:included]).to be false
    expect(excluded[:exclusion_reason]).to eq("Non-billable unit")
    expect(excluded[:amount]).to eq(BigDecimal("0.00"))
  end

  it "distributes by area_based weights" do
    result = described_class.new(
      building: building,
      amount: "400.00",
      allocation_method: "area_based"
    ).call

    expect(result).to be_success
    by_unit = result.data[:allocations].index_by { |r| r[:unit].id }
    expect(by_unit[u1.id][:amount]).to eq(BigDecimal("100.00"))
    expect(by_unit[u2.id][:amount]).to eq(BigDecimal("200.00"))
    expect(by_unit[u3.id][:amount]).to eq(BigDecimal("100.00"))
  end

  it "distributes by person_based occupants_count and excludes zero-occupant units" do
    u1.update!(occupants_count: 2)
    u2.update!(occupants_count: 4)
    u3.update!(occupants_count: 0)

    result = described_class.new(
      building: building,
      amount: "600.00",
      allocation_method: "person_based"
    ).call

    expect(result).to be_success
    by_unit = result.data[:allocations].index_by { |r| r[:unit].id }
    expect(by_unit[u1.id][:amount]).to eq(BigDecimal("200.00"))
    expect(by_unit[u2.id][:amount]).to eq(BigDecimal("400.00"))
    expect(by_unit[u3.id][:included]).to be false
    expect(by_unit[u3.id][:exclusion_reason]).to eq("Zero occupants / persons")
  end

  it "supports person-wise exclusions within person_based allocation" do
    u1.update!(occupants_count: 4)
    u2.update!(occupants_count: 2)
    u3.update!(occupants_count: 3)

    result = described_class.new(
      building: building,
      amount: "400.00",
      allocation_method: "person_based",
      allocation_config: {
        person_exclusions: [
          { unit_id: u1.id, excluded_persons: 2, reason: "2 members travelling" },
          { unit_id: u3.id, excluded_persons: 3, reason: "All 3 away" }
        ]
      }
    ).call

    expect(result).to be_success
    by_unit = result.data[:allocations].index_by { |r| r[:unit].id }
    # u1 effective = 2, u2 effective = 2, u3 effective = 0 (excluded)
    expect(by_unit[u1.id][:amount]).to eq(BigDecimal("200.00"))
    expect(by_unit[u2.id][:amount]).to eq(BigDecimal("200.00"))
    expect(by_unit[u3.id][:included]).to be false
    expect(by_unit[u3.id][:exclusion_reason]).to eq("All 3 away")
  end

  it "distributes by floor_based and records exclusion reasons for other floors" do
    result = described_class.new(
      building: building,
      amount: "300.00",
      allocation_method: "floor_based",
      allocation_config: { floor_ids: [ floor1.id ] }
    ).call

    expect(result).to be_success
    by_unit = result.data[:allocations].index_by { |r| r[:unit].id }
    expect(by_unit[u1.id][:amount]).to eq(BigDecimal("150.00"))
    expect(by_unit[u2.id][:amount]).to eq(BigDecimal("150.00"))
    expect(by_unit[u3.id][:included]).to be false
    expect(by_unit[u3.id][:exclusion_reason]).to eq("Outside selected floor(s)")
  end

  it "distributes by region_based" do
    result = described_class.new(
      building: building,
      amount: "500.00",
      allocation_method: "region_based",
      allocation_config: { region_ids: [ region_north.id ] }
    ).call

    expect(result).to be_success
    by_unit = result.data[:allocations].index_by { |r| r[:unit].id }
    expect(by_unit[u1.id][:amount]).to eq(BigDecimal("250.00"))
    expect(by_unit[u3.id][:amount]).to eq(BigDecimal("250.00"))
    expect(by_unit[u2.id][:included]).to be false
    expect(by_unit[u2.id][:exclusion_reason]).to eq("Outside selected region(s)")
  end

  it "distributes by selected_units and respects manual exclusions" do
    result = described_class.new(
      building: building,
      amount: "200.00",
      allocation_method: "selected_units",
      allocation_config: {
        unit_ids: [ u1.id, u2.id ],
        excluded_units: [ { unit_id: u2.id, reason: "Owner exemption granted" } ]
      }
    ).call

    expect(result).to be_success
    by_unit = result.data[:allocations].index_by { |r| r[:unit].id }
    expect(by_unit[u1.id][:amount]).to eq(BigDecimal("200.00"))
    expect(by_unit[u2.id][:included]).to be false
    expect(by_unit[u2.id][:exclusion_reason]).to eq("Owner exemption granted")
  end

  it "distributes by custom_percentage and validates 100.00% total" do
    invalid = described_class.new(
      building: building,
      amount: "100.00",
      allocation_method: "custom_percentage",
      allocation_config: { percentages: { u1.id.to_s => "50", u2.id.to_s => "40" } }
    ).call
    expect(invalid).to be_failure
    expect(invalid.error_code).to eq("invalid_percentage_total")

    valid = described_class.new(
      building: building,
      amount: "1000.00",
      allocation_method: "custom_percentage",
      allocation_config: { percentages: { u1.id.to_s => "25", u2.id.to_s => "75" } }
    ).call
    expect(valid).to be_success
    by_unit = valid.data[:allocations].index_by { |r| r[:unit].id }
    expect(by_unit[u1.id][:amount]).to eq(BigDecimal("250.00"))
    expect(by_unit[u2.id][:amount]).to eq(BigDecimal("750.00"))
  end

  it "distributes by usage_based quantities" do
    result = described_class.new(
      building: building,
      amount: "900.00",
      allocation_method: "usage_based",
      allocation_config: { usages: { u1.id.to_s => "100", u2.id.to_s => "200" } }
    ).call

    expect(result).to be_success
    by_unit = result.data[:allocations].index_by { |r| r[:unit].id }
    expect(by_unit[u1.id][:amount]).to eq(BigDecimal("300.00"))
    expect(by_unit[u2.id][:amount]).to eq(BigDecimal("600.00"))
    expect(by_unit[u3.id][:included]).to be false
    expect(by_unit[u3.id][:exclusion_reason]).to eq("Zero usage recorded")
  end
end
