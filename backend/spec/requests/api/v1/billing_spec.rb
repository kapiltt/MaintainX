require "rails_helper"

RSpec.describe "Api::V1::Billing (Invoices & Payments)", type: :request do
  let(:org) { create(:organization) }
  let(:other_org) { create(:organization) }
  let(:building) { create(:building, organization: org) }
  let(:treasurer) { create(:user) }
  let(:tenant) { create(:user) }
  let(:other_tenant) { create(:user) }
  let(:outsider) { create(:user) }
  let!(:category) { create(:expense_category, organization: org) }
  let!(:u1) { create(:unit, building: building, unit_number: "A-101", tenant_user: tenant) }
  let!(:u2) { create(:unit, building: building, unit_number: "A-102", tenant_user: other_tenant) }

  before do
    create(:organization_membership, :treasurer, user: treasurer, organization: org)
    create(:organization_membership, :tenant, user: tenant, organization: org)
    create(:organization_membership, :tenant, user: other_tenant, organization: org)
    create(:organization_membership, :building_admin, user: outsider, organization: other_org)
  end

  it "generates invoices from a published expense, prevents duplicates, and handles partial payments & reversals" do
    expense = create(:expense, building: building, expense_category: category, amount: BigDecimal("400.00"), allocation_method: "equal")
    Expenses::PublishExpenseService.new(expense: expense, publisher: treasurer).call

    post "/api/v1/organizations/#{org.id}/buildings/#{building.id}/invoices/generate_from_expense",
         params: { expense_id: expense.id, billing_type: "monthly", billing_period: "2026-12" },
         headers: auth_headers_for(treasurer),
         as: :json

    expect(response).to have_http_status(:created)
    expect(json_body["data"].size).to eq(2)
    u1_invoice = json_body["data"].find { |i| i["unit_id"] == u1.id }
    expect(u1_invoice["total_amount"]).to eq("200.0")
    expect(u1_invoice["status"]).to eq("unpaid")

    # Duplicate generation must be prevented
    post "/api/v1/organizations/#{org.id}/buildings/#{building.id}/invoices/generate_from_expense",
         params: { expense_id: expense.id, billing_type: "monthly", billing_period: "2026-12" },
         headers: auth_headers_for(treasurer),
         as: :json
    expect(response).to have_http_status(:unprocessable_entity)
    expect(json_body["error"]["code"]).to eq("duplicate_invoice")

    # Tenant sees only their own unit's invoice
    get "/api/v1/organizations/#{org.id}/buildings/#{building.id}/invoices",
        headers: auth_headers_for(tenant),
        as: :json
    expect(response).to have_http_status(:ok)
    expect(json_body["data"].size).to eq(1)
    expect(json_body["data"].first["unit_id"]).to eq(u1.id)

    # Tenant submits partial payment #1 via UPI
    post "/api/v1/organizations/#{org.id}/buildings/#{building.id}/invoices/#{u1_invoice['id']}/payments",
         params: { payment: { amount: "120.00", payment_method: "upi", reference_number: "UPI-123" } },
         headers: auth_headers_for(tenant),
         as: :json
    expect(response).to have_http_status(:created)
    p1_id = json_body["data"]["id"]

    # Tenant cannot verify their own payment
    post "/api/v1/organizations/#{org.id}/buildings/#{building.id}/payments/#{p1_id}/verify",
         headers: auth_headers_for(tenant),
         as: :json
    expect(response).to have_http_status(:forbidden)

    # Treasurer verifies payment #1 -> invoice becomes partially_paid (balance 80.0)
    post "/api/v1/organizations/#{org.id}/buildings/#{building.id}/payments/#{p1_id}/verify",
         headers: auth_headers_for(treasurer),
         as: :json
    expect(response).to have_http_status(:ok)
    expect(json_body["data"]["status"]).to eq("verified")

    get "/api/v1/organizations/#{org.id}/buildings/#{building.id}/invoices/#{u1_invoice['id']}",
        headers: auth_headers_for(treasurer),
        as: :json
    expect(json_body["data"]["status"]).to eq("partially_paid")
    expect(json_body["data"]["paid_amount"]).to eq("120.0")
    expect(json_body["data"]["balance_due"]).to eq("80.0")

    # Payment #2 via bank_transfer for remaining 80.00 -> invoice becomes paid
    post "/api/v1/organizations/#{org.id}/buildings/#{building.id}/invoices/#{u1_invoice['id']}/payments",
         params: { payment: { amount: "80.00", payment_method: "bank_transfer", reference_number: "NEFT-99" } },
         headers: auth_headers_for(tenant),
         as: :json
    p2_id = json_body["data"]["id"]

    post "/api/v1/organizations/#{org.id}/buildings/#{building.id}/payments/#{p2_id}/verify",
         headers: auth_headers_for(treasurer),
         as: :json
    expect(response).to have_http_status(:ok)

    get "/api/v1/organizations/#{org.id}/buildings/#{building.id}/invoices/#{u1_invoice['id']}",
        headers: auth_headers_for(treasurer),
        as: :json
    expect(json_body["data"]["status"]).to eq("paid")
    expect(json_body["data"]["balance_due"]).to eq("0.0")

    # Treasurer reverses payment #2 -> invoice returns to partially_paid
    post "/api/v1/organizations/#{org.id}/buildings/#{building.id}/payments/#{p2_id}/reverse",
         params: { reason: "Bank transfer bounced" },
         headers: auth_headers_for(treasurer),
         as: :json
    expect(response).to have_http_status(:ok)
    expect(json_body["data"]["status"]).to eq("reversed")

    get "/api/v1/organizations/#{org.id}/buildings/#{building.id}/invoices/#{u1_invoice['id']}",
        headers: auth_headers_for(treasurer),
        as: :json
    expect(json_body["data"]["status"]).to eq("partially_paid")
    expect(json_body["data"]["balance_due"]).to eq("80.0")
  end

  it "blocks outsider from accessing building invoices or payments" do
    get "/api/v1/organizations/#{org.id}/buildings/#{building.id}/invoices",
        headers: auth_headers_for(outsider),
        as: :json
    expect(response).to have_http_status(:forbidden)
  end
end
