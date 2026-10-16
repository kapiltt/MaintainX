require "rails_helper"

RSpec.describe "Api::V1::Expenses", type: :request do
  let(:org) { create(:organization) }
  let(:other_org) { create(:organization) }
  let(:building) { create(:building, organization: org) }
  let(:treasurer) { create(:user) }
  let(:tenant) { create(:user) }
  let(:outsider) { create(:user) }
  let!(:category) { create(:expense_category, organization: org, name: "Utilities", code: "UTIL") }
  let!(:u1) { create(:unit, building: building, unit_number: "101", area_sqft: BigDecimal("1000")) }
  let!(:u2) { create(:unit, building: building, unit_number: "102", area_sqft: BigDecimal("1000")) }

  before do
    create(:organization_membership, :treasurer, user: treasurer, organization: org)
    create(:organization_membership, :tenant, user: tenant, organization: org)
    create(:organization_membership, :building_admin, user: outsider, organization: other_org)
  end

  it "allows treasurer to preview, create, and publish an expense with allocations" do
    post "/api/v1/organizations/#{org.id}/buildings/#{building.id}/expenses/preview",
         params: { expense: { amount: "250.00", allocation_method: "equal" } },
         headers: auth_headers_for(treasurer),
         as: :json

    expect(response).to have_http_status(:ok)
    expect(json_body["data"]["reconciled"]).to be true
    expect(json_body["data"]["allocated_total"]).to eq("250.0")

    post "/api/v1/organizations/#{org.id}/buildings/#{building.id}/expenses",
         params: {
           expense: {
             expense_category_id: category.id,
             title: "Water Supply Bill",
             amount: "250.00",
             expense_date: Date.current.iso8601,
             allocation_method: "equal",
             receipt_reference: "INV-2026-01"
           }
         },
         headers: auth_headers_for(treasurer),
         as: :json

    expect(response).to have_http_status(:created)
    expense_id = json_body["data"]["id"]
    expect(json_body["data"]["status"]).to eq("draft")

    post "/api/v1/organizations/#{org.id}/buildings/#{building.id}/expenses/#{expense_id}/publish",
         headers: auth_headers_for(treasurer),
         as: :json

    expect(response).to have_http_status(:ok)
    expect(json_body["data"]["status"]).to eq("published")
    expect(json_body["data"]["allocations"].size).to eq(2)
  end

  it "forbids tenant and outsider from accessing or creating expenses" do
    get "/api/v1/organizations/#{org.id}/buildings/#{building.id}/expenses",
        headers: auth_headers_for(tenant),
        as: :json
    expect(response).to have_http_status(:forbidden)

    get "/api/v1/organizations/#{org.id}/buildings/#{building.id}/expenses",
        headers: auth_headers_for(outsider),
        as: :json
    expect(response).to have_http_status(:forbidden)
  end

  it "allows updating non-financial metadata and revising a published expense when no invoices exist" do
    expense = create(:expense, building: building, expense_category: category, amount: BigDecimal("300.00"))
    Expenses::PublishExpenseService.new(expense: expense, publisher: treasurer).call

    patch "/api/v1/organizations/#{org.id}/buildings/#{building.id}/expenses/#{expense.id}",
          params: { expense: { title: "Updated Water Bill", receipt_reference: "INV-999" } },
          headers: auth_headers_for(treasurer),
          as: :json
    expect(response).to have_http_status(:ok)
    expect(json_body["data"]["title"]).to eq("Updated Water Bill")

    post "/api/v1/organizations/#{org.id}/buildings/#{building.id}/expenses/#{expense.id}/revise",
         headers: auth_headers_for(treasurer),
         as: :json
    expect(response).to have_http_status(:created)
    expect(json_body["data"]["status"]).to eq("draft")
    expect(expense.reload.status).to eq("cancelled")

    # Block revise if invoices have already been generated
    new_draft = Expense.find(json_body["data"]["id"])
    Expenses::PublishExpenseService.new(expense: new_draft, publisher: treasurer).call
    Billing::GenerateInvoicesFromExpenseService.new(expense: new_draft, creator: treasurer).call

    post "/api/v1/organizations/#{org.id}/buildings/#{building.id}/expenses/#{new_draft.id}/revise",
         headers: auth_headers_for(treasurer),
         as: :json
    expect(response).to have_http_status(:unprocessable_entity)
    expect(json_body["error"]["code"]).to eq("invoices_already_generated")
  end

  it "hides draft and cancelled expenses from owner while showing published ones" do
    owner = create(:user)
    create(:organization_membership, :owner, user: owner, organization: org)
    u1.update!(owner_user: owner)

    draft_exp = create(:expense, building: building, expense_category: category, title: "Draft Bill", status: "draft")
    cancelled_exp = create(:expense, building: building, expense_category: category, title: "Cancelled Bill", status: "cancelled")
    published_exp = create(:expense, building: building, expense_category: category, title: "Published Bill", status: "draft")
    Expenses::PublishExpenseService.new(expense: published_exp, publisher: treasurer).call

    get "/api/v1/organizations/#{org.id}/buildings/#{building.id}/expenses",
        headers: auth_headers_for(owner),
        as: :json
    expect(response).to have_http_status(:ok)
    titles = json_body["data"].map { |e| e["title"] }
    expect(titles).to eq([ "Published Bill" ])

    get "/api/v1/organizations/#{org.id}/buildings/#{building.id}/expenses/#{draft_exp.id}",
        headers: auth_headers_for(owner),
        as: :json
    expect(response).to have_http_status(:forbidden)

    get "/api/v1/organizations/#{org.id}/buildings/#{building.id}/expenses/#{cancelled_exp.id}",
        headers: auth_headers_for(owner),
        as: :json
    expect(response).to have_http_status(:forbidden)

    get "/api/v1/organizations/#{org.id}/buildings/#{building.id}/expenses/#{published_exp.id}",
        headers: auth_headers_for(owner),
        as: :json
    expect(response).to have_http_status(:ok)

    # Treasurer can still see draft, cancelled, and published
    get "/api/v1/organizations/#{org.id}/buildings/#{building.id}/expenses",
        headers: auth_headers_for(treasurer),
        as: :json
    expect(response).to have_http_status(:ok)
    expect(json_body["data"].size).to eq(3)
  end
end
