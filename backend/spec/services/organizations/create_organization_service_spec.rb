require "rails_helper"

RSpec.describe Organizations::CreateOrganizationService do
  let(:creator) { create(:user) }

  it "creates the organization and assigns creator as building_admin in a transaction" do
    result = described_class.new(
      creator: creator,
      params: { name: "Oakridge Condominiums", slug: "oakridge-condos" }
    ).call

    expect(result).to be_success
    org = result.data
    expect(org.name).to eq("Oakridge Condominiums")
    expect(org.slug).to eq("oakridge-condos")
    expect(creator.role_for(org)).to eq("building_admin")
  end

  it "returns validation errors when name is missing" do
    result = described_class.new(creator: creator, params: { name: "" }).call

    expect(result).to be_failure
    expect(result.error_code).to eq("validation_error")
  end
end
