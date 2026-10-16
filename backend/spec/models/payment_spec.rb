require "rails_helper"

RSpec.describe Payment, type: :model do
  it "prevents deleting verified or reversed payments" do
    org = create(:organization)
    building = create(:building, organization: org)
    unit = create(:unit, building: building)
    creator = create(:user)

    invoice = Invoice.create!(
      organization: org,
      building: building,
      unit: unit,
      created_by_user: creator,
      invoice_number: "INV-TEST-1",
      billing_type: "one_time",
      title: "Maintenance",
      total_amount: BigDecimal("500.00"),
      issued_on: Date.current,
      due_on: Date.current + 10.days
    )

    payment = Payment.create!(
      invoice: invoice,
      submitted_by_user: creator,
      amount: BigDecimal("500.00"),
      payment_method: "upi",
      status: "verified",
      paid_on: Date.current
    )

    expect(payment.destroy).to be false
    expect(payment.errors[:base]).to include("Verified or reversed financial transactions cannot be deleted; use reversals")
  end
end
