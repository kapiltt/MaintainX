require "rails_helper"

RSpec.describe Expenses::PublishExpenseService do
  let(:org) { create(:organization) }
  let(:building) { create(:building, organization: org) }
  let(:user) { create(:user) }
  let!(:u1) { create(:unit, building: building, unit_number: "101") }
  let!(:u2) { create(:unit, building: building, unit_number: "102") }
  let(:expense) { create(:expense, building: building, amount: BigDecimal("500.00"), allocation_method: "equal") }

  it "creates immutable allocation snapshots and prevents re-publishing or editing" do
    result = described_class.new(expense: expense, publisher: user).call

    expect(result).to be_success
    expect(expense.reload.status).to eq("published")
    expect(expense.expense_allocations.count).to eq(2)
    expect(expense.expense_allocations.sum(:amount)).to eq(BigDecimal("500.00"))

    second_publish = described_class.new(expense: expense, publisher: user).call
    expect(second_publish).to be_failure
    expect(second_publish.error_code).to eq("already_published")

    expect(expense.update(amount: BigDecimal("999.00"))).to be false
    expect(expense.errors[:base]).to include("Published expenses cannot be modified")
  end
end
