# This file is auto-generated from the current state of the database. Instead
# of editing this file, please use the migrations feature of Active Record to
# incrementally modify your database, and then regenerate this schema definition.
#
# This file is the source Rails uses to define your schema when running `bin/rails
# db:schema:load`. When creating a new database, `bin/rails db:schema:load` tends to
# be faster and is potentially less error prone than running all of your
# migrations from scratch. Old migrations may fail to apply correctly if those
# migrations use external dependencies or application code.
#
# It's strongly recommended that you check this file into your version control system.

ActiveRecord::Schema[8.1].define(version: 2026_12_07_000019) do
  # These are extensions that must be enabled in order to support this database
  enable_extension "pg_catalog.plpgsql"

  create_table "audit_logs", force: :cascade do |t|
    t.bigint "organization_id", null: false
    t.bigint "building_id"
    t.bigint "actor_user_id"
    t.string "action", null: false
    t.string "auditable_type", null: false
    t.bigint "auditable_id", null: false
    t.jsonb "metadata", default: {}, null: false
    t.datetime "created_at", null: false
    t.index ["action"], name: "index_audit_logs_on_action"
    t.index ["actor_user_id"], name: "index_audit_logs_on_actor_user_id"
    t.index ["auditable_type", "auditable_id"], name: "index_audit_logs_on_auditable_type_and_auditable_id"
    t.index ["building_id"], name: "index_audit_logs_on_building_id"
    t.index ["organization_id", "created_at"], name: "index_audit_logs_on_organization_id_and_created_at"
    t.index ["organization_id"], name: "index_audit_logs_on_organization_id"
  end

  create_table "building_memberships", force: :cascade do |t|
    t.bigint "organization_id", null: false
    t.bigint "building_id", null: false
    t.bigint "user_id", null: false
    t.string "role", null: false
    t.string "status", default: "active", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["building_id", "role"], name: "index_building_memberships_on_building_id_and_role"
    t.index ["building_id", "user_id"], name: "index_building_memberships_on_building_id_and_user_id", unique: true
    t.index ["building_id"], name: "index_building_memberships_on_building_id"
    t.index ["organization_id"], name: "index_building_memberships_on_organization_id"
    t.index ["status"], name: "index_building_memberships_on_status"
    t.index ["user_id"], name: "index_building_memberships_on_user_id"
  end

  create_table "buildings", force: :cascade do |t|
    t.bigint "organization_id", null: false
    t.string "name", null: false
    t.string "code", null: false
    t.string "building_type", default: "residential", null: false
    t.string "status", default: "active", null: false
    t.string "address_line_1"
    t.string "address_line_2"
    t.string "city"
    t.string "state"
    t.string "postal_code"
    t.string "country"
    t.decimal "total_area_sqft", precision: 12, scale: 2, default: "0.0", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["building_type"], name: "index_buildings_on_building_type"
    t.index ["organization_id", "code"], name: "index_buildings_on_organization_id_and_code", unique: true
    t.index ["organization_id"], name: "index_buildings_on_organization_id"
    t.index ["status"], name: "index_buildings_on_status"
  end

  create_table "expense_allocations", force: :cascade do |t|
    t.bigint "organization_id", null: false
    t.bigint "expense_id", null: false
    t.bigint "unit_id", null: false
    t.boolean "included", default: true, null: false
    t.string "exclusion_reason"
    t.decimal "allocation_basis_value", precision: 12, scale: 4
    t.decimal "share_percentage", precision: 7, scale: 4, default: "0.0", null: false
    t.decimal "amount", precision: 12, scale: 2, default: "0.0", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["expense_id", "unit_id"], name: "index_expense_allocations_on_expense_id_and_unit_id", unique: true
    t.index ["expense_id"], name: "index_expense_allocations_on_expense_id"
    t.index ["included"], name: "index_expense_allocations_on_included"
    t.index ["organization_id"], name: "index_expense_allocations_on_organization_id"
    t.index ["unit_id"], name: "index_expense_allocations_on_unit_id"
    t.check_constraint "amount >= 0::numeric", name: "chk_expense_allocations_non_negative_amount"
  end

  create_table "expense_categories", force: :cascade do |t|
    t.bigint "organization_id", null: false
    t.string "name", null: false
    t.string "code", null: false
    t.text "description"
    t.boolean "active", default: true, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["active"], name: "index_expense_categories_on_active"
    t.index ["organization_id", "code"], name: "index_expense_categories_on_organization_id_and_code", unique: true
    t.index ["organization_id"], name: "index_expense_categories_on_organization_id"
  end

  create_table "expenses", force: :cascade do |t|
    t.bigint "organization_id", null: false
    t.bigint "building_id", null: false
    t.bigint "expense_category_id", null: false
    t.bigint "created_by_user_id", null: false
    t.bigint "published_by_user_id"
    t.string "title", null: false
    t.text "description"
    t.decimal "amount", precision: 12, scale: 2, null: false
    t.string "currency", default: "USD", null: false
    t.date "expense_date", null: false
    t.string "allocation_method", null: false
    t.jsonb "allocation_config", default: {}, null: false
    t.string "receipt_url"
    t.string "receipt_reference"
    t.string "status", default: "draft", null: false
    t.datetime "published_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["allocation_method"], name: "index_expenses_on_allocation_method"
    t.index ["building_id"], name: "index_expenses_on_building_id"
    t.index ["created_by_user_id"], name: "index_expenses_on_created_by_user_id"
    t.index ["expense_category_id"], name: "index_expenses_on_expense_category_id"
    t.index ["expense_date"], name: "index_expenses_on_expense_date"
    t.index ["organization_id"], name: "index_expenses_on_organization_id"
    t.index ["published_by_user_id"], name: "index_expenses_on_published_by_user_id"
    t.index ["status"], name: "index_expenses_on_status"
    t.check_constraint "amount > 0::numeric", name: "chk_expenses_positive_amount"
  end

  create_table "floors", force: :cascade do |t|
    t.bigint "organization_id", null: false
    t.bigint "building_id", null: false
    t.bigint "wing_id"
    t.string "name", null: false
    t.integer "floor_number", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["building_id", "floor_number"], name: "idx_floors_building_number_no_wing", unique: true, where: "(wing_id IS NULL)"
    t.index ["building_id", "wing_id", "floor_number"], name: "idx_floors_building_wing_number", unique: true, where: "(wing_id IS NOT NULL)"
    t.index ["building_id"], name: "index_floors_on_building_id"
    t.index ["organization_id"], name: "index_floors_on_organization_id"
    t.index ["wing_id"], name: "index_floors_on_wing_id"
  end

  create_table "invoice_line_items", force: :cascade do |t|
    t.bigint "invoice_id", null: false
    t.bigint "expense_allocation_id"
    t.string "description", null: false
    t.decimal "amount", precision: 12, scale: 2, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["expense_allocation_id"], name: "index_invoice_line_items_on_expense_allocation_id"
    t.index ["invoice_id"], name: "index_invoice_line_items_on_invoice_id"
    t.check_constraint "amount >= 0::numeric", name: "chk_invoice_line_items_non_negative_amount"
  end

  create_table "invoices", force: :cascade do |t|
    t.bigint "organization_id", null: false
    t.bigint "building_id", null: false
    t.bigint "unit_id", null: false
    t.bigint "expense_id"
    t.bigint "created_by_user_id", null: false
    t.string "invoice_number", null: false
    t.string "billing_type", null: false
    t.string "billing_period"
    t.string "title", null: false
    t.text "description"
    t.decimal "total_amount", precision: 12, scale: 2, null: false
    t.decimal "paid_amount", precision: 12, scale: 2, default: "0.0", null: false
    t.decimal "balance_due", precision: 12, scale: 2, null: false
    t.string "currency", default: "USD", null: false
    t.string "status", default: "unpaid", null: false
    t.date "issued_on", null: false
    t.date "due_on", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["building_id", "unit_id", "billing_period"], name: "idx_invoices_unique_monthly_unit_period", unique: true, where: "(((billing_type)::text = 'monthly'::text) AND ((status)::text <> 'void'::text))"
    t.index ["building_id"], name: "index_invoices_on_building_id"
    t.index ["created_by_user_id"], name: "index_invoices_on_created_by_user_id"
    t.index ["due_on"], name: "index_invoices_on_due_on"
    t.index ["expense_id", "unit_id"], name: "idx_invoices_unique_expense_unit", unique: true, where: "((expense_id IS NOT NULL) AND ((status)::text <> 'void'::text))"
    t.index ["expense_id"], name: "index_invoices_on_expense_id"
    t.index ["organization_id", "invoice_number"], name: "index_invoices_on_organization_id_and_invoice_number", unique: true
    t.index ["organization_id"], name: "index_invoices_on_organization_id"
    t.index ["status"], name: "index_invoices_on_status"
    t.index ["unit_id"], name: "index_invoices_on_unit_id"
    t.check_constraint "balance_due >= 0::numeric", name: "chk_invoices_non_negative_balance"
    t.check_constraint "paid_amount >= 0::numeric", name: "chk_invoices_non_negative_paid"
    t.check_constraint "total_amount > 0::numeric", name: "chk_invoices_positive_total"
  end

  create_table "maintenance_requests", force: :cascade do |t|
    t.bigint "organization_id", null: false
    t.bigint "building_id", null: false
    t.bigint "unit_id"
    t.bigint "reported_by_user_id", null: false
    t.bigint "assigned_to_user_id"
    t.string "ticket_number", null: false
    t.string "title", null: false
    t.text "description", null: false
    t.string "category", default: "general", null: false
    t.string "priority", default: "medium", null: false
    t.string "status", default: "open", null: false
    t.decimal "estimated_cost", precision: 12, scale: 2, default: "0.0", null: false
    t.decimal "actual_cost", precision: 12, scale: 2, default: "0.0", null: false
    t.text "resolution_notes"
    t.datetime "resolved_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["assigned_to_user_id"], name: "index_maintenance_requests_on_assigned_to_user_id"
    t.index ["building_id"], name: "index_maintenance_requests_on_building_id"
    t.index ["category"], name: "index_maintenance_requests_on_category"
    t.index ["organization_id", "ticket_number"], name: "idx_on_organization_id_ticket_number_05ea209a61", unique: true
    t.index ["organization_id"], name: "index_maintenance_requests_on_organization_id"
    t.index ["priority"], name: "index_maintenance_requests_on_priority"
    t.index ["reported_by_user_id"], name: "index_maintenance_requests_on_reported_by_user_id"
    t.index ["status"], name: "index_maintenance_requests_on_status"
    t.index ["unit_id"], name: "index_maintenance_requests_on_unit_id"
  end

  create_table "notifications", force: :cascade do |t|
    t.bigint "organization_id", null: false
    t.bigint "user_id", null: false
    t.string "title", null: false
    t.text "body", null: false
    t.string "notification_type", default: "info", null: false
    t.datetime "read_at"
    t.jsonb "metadata", default: {}, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["notification_type"], name: "index_notifications_on_notification_type"
    t.index ["organization_id"], name: "index_notifications_on_organization_id"
    t.index ["user_id", "read_at"], name: "index_notifications_on_user_id_and_read_at"
    t.index ["user_id"], name: "index_notifications_on_user_id"
  end

  create_table "organization_memberships", force: :cascade do |t|
    t.bigint "user_id", null: false
    t.bigint "organization_id", null: false
    t.string "role", null: false
    t.string "status", default: "active", null: false
    t.datetime "joined_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["organization_id", "role"], name: "index_organization_memberships_on_organization_id_and_role"
    t.index ["organization_id"], name: "index_organization_memberships_on_organization_id"
    t.index ["status"], name: "index_organization_memberships_on_status"
    t.index ["user_id", "organization_id"], name: "index_organization_memberships_on_user_id_and_organization_id", unique: true
    t.index ["user_id"], name: "index_organization_memberships_on_user_id"
  end

  create_table "organizations", force: :cascade do |t|
    t.string "name", null: false
    t.string "slug", null: false
    t.string "status", default: "active", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["slug"], name: "index_organizations_on_slug", unique: true
    t.index ["status"], name: "index_organizations_on_status"
  end

  create_table "payments", force: :cascade do |t|
    t.bigint "organization_id", null: false
    t.bigint "building_id", null: false
    t.bigint "invoice_id", null: false
    t.bigint "submitted_by_user_id", null: false
    t.bigint "verified_by_user_id"
    t.bigint "reversed_by_user_id"
    t.decimal "amount", precision: 12, scale: 2, null: false
    t.string "currency", default: "USD", null: false
    t.string "payment_method", null: false
    t.string "status", default: "pending", null: false
    t.string "reference_number"
    t.date "paid_on", null: false
    t.datetime "verified_at"
    t.datetime "rejected_at"
    t.string "rejection_reason"
    t.datetime "reversed_at"
    t.string "reversal_reason"
    t.text "notes"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["building_id"], name: "index_payments_on_building_id"
    t.index ["invoice_id"], name: "index_payments_on_invoice_id"
    t.index ["organization_id"], name: "index_payments_on_organization_id"
    t.index ["paid_on"], name: "index_payments_on_paid_on"
    t.index ["payment_method"], name: "index_payments_on_payment_method"
    t.index ["reversed_by_user_id"], name: "index_payments_on_reversed_by_user_id"
    t.index ["status"], name: "index_payments_on_status"
    t.index ["submitted_by_user_id"], name: "index_payments_on_submitted_by_user_id"
    t.index ["verified_by_user_id"], name: "index_payments_on_verified_by_user_id"
    t.check_constraint "amount > 0::numeric", name: "chk_payments_positive_amount"
  end

  create_table "refresh_tokens", force: :cascade do |t|
    t.bigint "user_id", null: false
    t.string "token_digest", null: false
    t.string "family_id", null: false
    t.datetime "expires_at", null: false
    t.datetime "revoked_at"
    t.string "replaced_by_token_digest"
    t.string "user_agent"
    t.string "ip_address"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["expires_at"], name: "index_refresh_tokens_on_expires_at"
    t.index ["family_id"], name: "index_refresh_tokens_on_family_id"
    t.index ["token_digest"], name: "index_refresh_tokens_on_token_digest", unique: true
    t.index ["user_id"], name: "index_refresh_tokens_on_user_id"
  end

  create_table "regions", force: :cascade do |t|
    t.bigint "organization_id", null: false
    t.bigint "building_id", null: false
    t.string "name", null: false
    t.string "code", null: false
    t.text "description"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["building_id", "code"], name: "index_regions_on_building_id_and_code", unique: true
    t.index ["building_id"], name: "index_regions_on_building_id"
    t.index ["organization_id"], name: "index_regions_on_organization_id"
  end

  create_table "units", force: :cascade do |t|
    t.bigint "organization_id", null: false
    t.bigint "building_id", null: false
    t.bigint "floor_id"
    t.bigint "wing_id"
    t.bigint "region_id"
    t.bigint "owner_user_id"
    t.bigint "tenant_user_id"
    t.string "unit_number", null: false
    t.string "unit_type", null: false
    t.decimal "area_sqft", precision: 10, scale: 2, default: "0.0", null: false
    t.string "occupancy_status", default: "vacant", null: false
    t.boolean "billable", default: true, null: false
    t.text "description"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.integer "occupants_count", default: 1, null: false
    t.index ["billable"], name: "index_units_on_billable"
    t.index ["building_id", "unit_number"], name: "index_units_on_building_id_and_unit_number", unique: true
    t.index ["building_id"], name: "index_units_on_building_id"
    t.index ["floor_id"], name: "index_units_on_floor_id"
    t.index ["occupancy_status"], name: "index_units_on_occupancy_status"
    t.index ["organization_id"], name: "index_units_on_organization_id"
    t.index ["owner_user_id"], name: "index_units_on_owner_user_id"
    t.index ["region_id"], name: "index_units_on_region_id"
    t.index ["tenant_user_id"], name: "index_units_on_tenant_user_id"
    t.index ["unit_type"], name: "index_units_on_unit_type"
    t.index ["wing_id"], name: "index_units_on_wing_id"
    t.check_constraint "occupants_count >= 0", name: "chk_units_non_negative_occupants"
  end

  create_table "users", force: :cascade do |t|
    t.string "first_name", null: false
    t.string "last_name", null: false
    t.string "email", null: false
    t.string "encrypted_password", default: "", null: false
    t.boolean "active", default: true, null: false
    t.boolean "super_admin", default: false, null: false
    t.string "reset_password_token"
    t.datetime "reset_password_sent_at"
    t.datetime "remember_created_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["active"], name: "index_users_on_active"
    t.index ["email"], name: "index_users_on_email", unique: true
    t.index ["reset_password_token"], name: "index_users_on_reset_password_token", unique: true
  end

  create_table "wings", force: :cascade do |t|
    t.bigint "organization_id", null: false
    t.bigint "building_id", null: false
    t.string "name", null: false
    t.string "code", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["building_id", "code"], name: "index_wings_on_building_id_and_code", unique: true
    t.index ["building_id"], name: "index_wings_on_building_id"
    t.index ["organization_id"], name: "index_wings_on_organization_id"
  end

  add_foreign_key "audit_logs", "buildings", on_delete: :nullify
  add_foreign_key "audit_logs", "organizations", on_delete: :cascade
  add_foreign_key "audit_logs", "users", column: "actor_user_id", on_delete: :nullify
  add_foreign_key "building_memberships", "buildings", on_delete: :cascade
  add_foreign_key "building_memberships", "organizations", on_delete: :cascade
  add_foreign_key "building_memberships", "users", on_delete: :cascade
  add_foreign_key "buildings", "organizations", on_delete: :cascade
  add_foreign_key "expense_allocations", "expenses", on_delete: :cascade
  add_foreign_key "expense_allocations", "organizations", on_delete: :cascade
  add_foreign_key "expense_allocations", "units", on_delete: :restrict
  add_foreign_key "expense_categories", "organizations", on_delete: :cascade
  add_foreign_key "expenses", "buildings", on_delete: :cascade
  add_foreign_key "expenses", "expense_categories", on_delete: :restrict
  add_foreign_key "expenses", "organizations", on_delete: :cascade
  add_foreign_key "expenses", "users", column: "created_by_user_id", on_delete: :restrict
  add_foreign_key "expenses", "users", column: "published_by_user_id", on_delete: :nullify
  add_foreign_key "floors", "buildings", on_delete: :cascade
  add_foreign_key "floors", "organizations", on_delete: :cascade
  add_foreign_key "floors", "wings", on_delete: :nullify
  add_foreign_key "invoice_line_items", "expense_allocations", on_delete: :nullify
  add_foreign_key "invoice_line_items", "invoices", on_delete: :cascade
  add_foreign_key "invoices", "buildings", on_delete: :cascade
  add_foreign_key "invoices", "expenses", on_delete: :nullify
  add_foreign_key "invoices", "organizations", on_delete: :cascade
  add_foreign_key "invoices", "units", on_delete: :restrict
  add_foreign_key "invoices", "users", column: "created_by_user_id", on_delete: :restrict
  add_foreign_key "maintenance_requests", "buildings", on_delete: :cascade
  add_foreign_key "maintenance_requests", "organizations", on_delete: :cascade
  add_foreign_key "maintenance_requests", "units", on_delete: :nullify
  add_foreign_key "maintenance_requests", "users", column: "assigned_to_user_id", on_delete: :nullify
  add_foreign_key "maintenance_requests", "users", column: "reported_by_user_id", on_delete: :restrict
  add_foreign_key "notifications", "organizations", on_delete: :cascade
  add_foreign_key "notifications", "users", on_delete: :cascade
  add_foreign_key "organization_memberships", "organizations", on_delete: :cascade
  add_foreign_key "organization_memberships", "users", on_delete: :cascade
  add_foreign_key "payments", "buildings", on_delete: :cascade
  add_foreign_key "payments", "invoices", on_delete: :restrict
  add_foreign_key "payments", "organizations", on_delete: :cascade
  add_foreign_key "payments", "users", column: "reversed_by_user_id", on_delete: :nullify
  add_foreign_key "payments", "users", column: "submitted_by_user_id", on_delete: :restrict
  add_foreign_key "payments", "users", column: "verified_by_user_id", on_delete: :nullify
  add_foreign_key "refresh_tokens", "users", on_delete: :cascade
  add_foreign_key "regions", "buildings", on_delete: :cascade
  add_foreign_key "regions", "organizations", on_delete: :cascade
  add_foreign_key "units", "buildings", on_delete: :cascade
  add_foreign_key "units", "floors", on_delete: :nullify
  add_foreign_key "units", "organizations", on_delete: :cascade
  add_foreign_key "units", "regions", on_delete: :nullify
  add_foreign_key "units", "users", column: "owner_user_id", on_delete: :nullify
  add_foreign_key "units", "users", column: "tenant_user_id", on_delete: :nullify
  add_foreign_key "units", "wings", on_delete: :nullify
  add_foreign_key "wings", "buildings", on_delete: :cascade
  add_foreign_key "wings", "organizations", on_delete: :cascade
end
