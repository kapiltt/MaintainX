require "rails_helper"

RSpec.describe "Api::V1::Operations (Work Orders, Reports, Notifications & Audit Logs)", type: :request do
  include ActiveJob::TestHelper

  let(:org) { create(:organization) }
  let(:other_org) { create(:organization) }
  let(:building) { create(:building, organization: org) }
  let(:admin) { create(:user) }
  let(:staff) { create(:user) }
  let(:tenant) { create(:user) }
  let(:outsider) { create(:user) }
  let!(:unit) { create(:unit, building: building, unit_number: "A-101", tenant_user: tenant) }

  before do
    create(:organization_membership, :building_admin, user: admin, organization: org)
    create(:organization_membership, :maintenance_staff, user: staff, organization: org)
    create(:organization_membership, :tenant, user: tenant, organization: org)
    create(:organization_membership, :building_admin, user: outsider, organization: other_org)
  end

  it "manages maintenance request -> work order assignment -> resolution and notifications" do
    # Tenant reports an issue
    post "/api/v1/organizations/#{org.id}/buildings/#{building.id}/maintenance_requests",
         params: {
           maintenance_request: {
             unit_id: unit.id,
             title: "Leaking Kitchen Pipe",
             description: "Water dripping under sink",
             category: "plumbing",
             priority: "high"
           }
         },
         headers: auth_headers_for(tenant),
         as: :json

    expect(response).to have_http_status(:created)
    req_id = json_body["data"]["id"]
    expect(json_body["data"]["status"]).to eq("open")

    # Tenant cannot assign work orders
    post "/api/v1/organizations/#{org.id}/buildings/#{building.id}/maintenance_requests/#{req_id}/assign",
         params: { assigned_to_user_id: staff.id },
         headers: auth_headers_for(tenant),
         as: :json
    expect(response).to have_http_status(:forbidden)

    # Admin assigns to maintenance_staff (triggers notification job)
    perform_enqueued_jobs do
      post "/api/v1/organizations/#{org.id}/buildings/#{building.id}/maintenance_requests/#{req_id}/assign",
           params: { assigned_to_user_id: staff.id },
           headers: auth_headers_for(admin),
           as: :json
    end
    expect(response).to have_http_status(:ok)
    expect(json_body["data"]["status"]).to eq("assigned")
    expect(json_body["data"]["assigned_to_user_id"]).to eq(staff.id)

    # Staff sees notification and marks it read
    get "/api/v1/organizations/#{org.id}/notifications", headers: auth_headers_for(staff), as: :json
    expect(response).to have_http_status(:ok)
    expect(json_body["data"].size).to eq(1)
    notif_id = json_body["data"].first["id"]

    patch "/api/v1/organizations/#{org.id}/notifications/#{notif_id}/mark_read",
          headers: auth_headers_for(staff),
          as: :json
    expect(response).to have_http_status(:ok)
    expect(json_body["data"]["read"]).to be true

    # Staff updates status to resolved with actual_cost
    patch "/api/v1/organizations/#{org.id}/buildings/#{building.id}/maintenance_requests/#{req_id}",
          params: {
            maintenance_request: {
              status: "resolved",
              actual_cost: "145.50",
              resolution_notes: "Replaced P-trap washer"
            }
          },
          headers: auth_headers_for(staff),
          as: :json
    expect(response).to have_http_status(:ok)
    expect(json_body["data"]["status"]).to eq("resolved")
    expect(json_body["data"]["actual_cost"]).to eq("145.5")
  end

  it "returns accurate BigDecimal financial summary report and blocks outsiders" do
    category = create(:expense_category, organization: org, name: "Repairs")
    expense = create(:expense, building: building, expense_category: category, amount: BigDecimal("600.00"), allocation_method: "equal")
    Expenses::PublishExpenseService.new(expense: expense, publisher: admin).call

    Billing::GenerateInvoicesFromExpenseService.new(expense: expense, creator: admin).call
    invoice = building.invoices.first
    pay_res = Billing::RecordPaymentService.new(
      invoice: invoice,
      submitter: tenant,
      params: { amount: "250.00", payment_method: "upi" }
    ).call
    Billing::VerifyPaymentService.new(payment: pay_res.data, verifier: admin).call

    get "/api/v1/organizations/#{org.id}/buildings/#{building.id}/reports/financial_summary",
        headers: auth_headers_for(admin),
        as: :json

    expect(response).to have_http_status(:ok)
    expect(json_body["data"]["total_published_expenses"]).to eq("600.0")
    expect(json_body["data"]["total_invoiced"]).to eq("600.0")
    expect(json_body["data"]["total_collected"]).to eq("250.0")
    expect(json_body["data"]["total_outstanding"]).to eq("350.0")

    get "/api/v1/organizations/#{org.id}/buildings/#{building.id}/reports/financial_summary",
        headers: auth_headers_for(outsider),
        as: :json
    expect(response).to have_http_status(:forbidden)
  end

  it "dispatches notifications for expenses, invoices, payments, and new maintenance requests" do
    category = create(:expense_category, organization: org, name: "Water")
    expense = create(:expense, building: building, expense_category: category, amount: BigDecimal("500.00"), allocation_method: "equal")

    perform_enqueued_jobs do
      Expenses::PublishExpenseService.new(expense: expense, publisher: admin).call
      Billing::GenerateInvoicesFromExpenseService.new(expense: expense, creator: admin).call
      invoice = building.invoices.first

      pay_res = Billing::RecordPaymentService.new(
        invoice: invoice,
        submitter: tenant,
        params: { amount: "200.00", payment_method: "upi" }
      ).call
      Billing::VerifyPaymentService.new(payment: pay_res.data, verifier: admin).call

      rejected_res = Billing::RecordPaymentService.new(
        invoice: invoice,
        submitter: tenant,
        params: { amount: "100.00", payment_method: "cash" }
      ).call
      Billing::RejectPaymentService.new(payment: rejected_res.data, actor: admin, reason: "Unreadable receipt").call

      Maintenance::CreateRequestService.new(
        building: building,
        reporter: tenant,
        params: { title: "Hallway Light Out", description: "Bulb flickers", priority: "low" }
      ).call
    end

    tenant_types = org.notifications.where(user_id: tenant.id).pluck(:notification_type)
    expect(tenant_types).to include("expense", "billing", "payment")

    admin_types = org.notifications.where(user_id: admin.id).pluck(:notification_type)
    expect(admin_types).to include("payment", "maintenance")

    staff_types = org.notifications.where(user_id: staff.id).pluck(:notification_type)
    expect(staff_types).to include("maintenance")
  end
end
